-- Ca đêm thất lạc: database cho bản miễn phí (GitHub Pages + Supabase).
-- Chạy cả tệp này một lần trong SQL Editor của Supabase. Chạy lại cũng không mất dữ liệu.
--
-- Mọi bảng nằm trong schema "quay", trình duyệt không đọc hay ghi thẳng được.
-- Trang game chỉ gọi được các hàm q_... ở cuối tệp, mỗi hàm tự kiểm tra người gọi.

create extension if not exists pgcrypto with schema extensions;
create schema if not exists quay;
revoke all on schema quay from public, anon, authenticated;

create table if not exists quay.users(
  id bigint generated always as identity primary key,
  name text not null, hash text not null, created timestamptz not null default now());
create unique index if not exists users_name on quay.users(lower(name));
alter table quay.users add column if not exists gid uuid unique; -- mã trong auth.users, khi tài khoản có email đã xác nhận hoặc vào bằng Google
alter table quay.users alter column hash drop not null; -- trống: tài khoản chỉ vào bằng Google, chưa đặt tên đăng nhập và mật khẩu
-- mail = true thì phải nhập đúng mã gửi qua email mới tạo được tài khoản. Chỉ bật sau khi cài xong hộp thư gửi mã (xem README).
create table if not exists quay.settings(one boolean primary key default true check (one), mail boolean not null default false);
insert into quay.settings default values on conflict do nothing;
alter table quay.settings enable row level security;
revoke all on quay.settings from public, anon, authenticated;
create table if not exists quay.sessions(
  token bytea primary key, user_id bigint not null references quay.users on delete cascade,
  expires timestamptz not null default now() + interval '60 days');
create index if not exists sessions_user on quay.sessions(user_id);
create table if not exists quay.saves(
  user_id bigint primary key references quay.users on delete cascade,
  data jsonb not null, updated timestamptz not null default now());
create table if not exists quay.players(
  user_id bigint primary key references quay.users on delete cascade,
  nick text not null, face int not null default 0, story int not null default 0, endless int not null default 0, streak int not null default 0,
  nights int not null default 0, endings int not null default 0, duo int not null default 0, mate text not null default '');
create index if not exists players_story on quay.players(story desc);
create index if not exists players_endless on quay.players(endless desc);
create index if not exists players_duo on quay.players(duo desc);
create table if not exists quay.notes(
  id bigint generated always as identity primary key,
  user_id bigint not null references quay.users on delete cascade, week int not null,
  sign text not null check (sign in ('nonla','scarf','flower','glasses')), act text not null check (act in ('give','refuse','bell')),
  unique(user_id, week, sign));
create index if not exists notes_week on quay.notes(week);
create table if not exists quay.votes(
  note_id bigint not null references quay.notes on delete cascade, user_id bigint not null references quay.users on delete cascade,
  v int not null check (v in (-1, 1)), primary key(note_id, user_id));
create index if not exists votes_user on quay.votes(user_id);
create table if not exists quay.hits(k text primary key, c int not null, until timestamptz not null);

alter table quay.users enable row level security;
alter table quay.sessions enable row level security;
alter table quay.saves enable row level security;
alter table quay.players enable row level security;
alter table quay.notes enable row level security;
alter table quay.votes enable row level security;
alter table quay.hits enable row level security;
revoke all on all tables in schema quay from public, anon, authenticated;

-- ---------- hàm nội bộ ----------
create or replace function quay.num(j jsonb, k text, top int) returns int language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(j -> k) = 'number' then least(greatest(floor((j ->> k)::numeric), 0), top)::int else 0 end $$;

-- ai đang gọi (null nếu chưa đăng nhập hoặc phiên hết hạn)
create or replace function quay.who(t text) returns bigint language sql stable set search_path = '' as $$
  select user_id from quay.sessions where token = extensions.digest(coalesce(t, ''), 'sha256') and expires > now() $$;

create or replace function quay.ip() returns text language sql stable set search_path = '' as $$
  select coalesce(h ->> 'cf-connecting-ip', trim(split_part(h ->> 'x-forwarded-for', ',', 1)), '?')
  from (select nullif(current_setting('request.headers', true), '')::json h) x $$;

-- đếm số lần trong 10 phút, trả về true nếu đã quá mức
create or replace function quay.tired(key text, top int) returns boolean language plpgsql set search_path = '' as $$
declare n int; begin
  if random() < .02 then delete from quay.hits where until < now(); end if;
  insert into quay.hits as h values (key, 1, now() + interval '10 minutes')
    on conflict (k) do update set c = case when h.until < now() then 1 else h.c + 1 end, until = case when h.until < now() then now() + interval '10 minutes' else h.until end
    returning c into n;
  return n > top; end $$;

create or replace function quay.enter(uid bigint) returns jsonb language plpgsql set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(32), 'hex'); begin
  delete from quay.sessions where user_id = uid and (expires < now() or token in (select token from quay.sessions where user_id = uid order by expires desc offset 9));
  insert into quay.sessions(token, user_id) values (extensions.digest(t, 'sha256'), uid);
  return jsonb_build_object('token', t, 'user', (select jsonb_build_object('id', id, 'name', case when hash is not null then name end, 'ext', hash is null) from quay.users where id = uid), 'save', (select data from quay.saves where user_id = uid), 'mail', (select mail from quay.settings)); end $$;

-- ---------- hàm trang game gọi ----------
-- Lỗi trả về dạng {"error": "..."} để bộ đếm số lần thử không bị hoàn tác.
-- pass là chuỗi đã băm sẵn ở trình duyệt (64 ký tự hex), database băm thêm một lần bằng bcrypt.
create or replace function quay.wrong(name text, pass text) returns text language sql immutable set search_path = '' as $$
  select case when coalesce(name, '') !~ '^[A-Za-z0-9_]{3,20}$' then 'Tên đăng nhập cần 3 đến 20 ký tự: chữ không dấu, số, dấu gạch dưới.' when coalesce(pass, '') !~ '^[0-9a-f]{64}$' then 'Mật khẩu không hợp lệ.' end $$;

-- Tạo tài khoản không cần email, chỉ dùng được khi quay.settings.mail còn tắt.
create or replace function public.q_register(name text, pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid bigint; e text := quay.wrong(name, pass); begin
  if (select mail from quay.settings) then return jsonb_build_object('error', 'Tạo tài khoản cần mã gửi qua email. Tải lại trang rồi thử lại nhé.', 'mail', true); end if;
  if e is not null then return jsonb_build_object('error', e); end if;
  if quay.tired('mở ' || quay.ip(), 10) then return jsonb_build_object('error', 'Bạn thử quá nhiều lần. Đợi 10 phút rồi thử lại.'); end if;
  insert into quay.users(name, hash) values (q_register.name, extensions.crypt(pass, extensions.gen_salt('bf', 9))) on conflict do nothing returning id into uid;
  if uid is null then return jsonb_build_object('error', 'Tên này đã có người dùng. Chọn tên khác nhé.'); end if;
  return quay.enter(uid); end $$;

-- Hỏi trước khi gửi mã: tên còn trống không.
create or replace function public.q_free(name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e text := quay.wrong(name, repeat('0', 64)); begin
  if e is null and quay.tired('hỏi ' || quay.ip(), 30) then e := 'Bạn thử quá nhiều lần. Đợi 10 phút rồi thử lại.'; end if;
  if e is null and exists (select 1 from quay.users u where lower(u.name) = lower(q_free.name)) then e := 'Tên này đã có người dùng. Chọn tên khác nhé.'; end if;
  return case when e is null then '{}'::jsonb else jsonb_build_object('error', e) end; end $$;

-- Tạo tài khoản sau khi đã nhập đúng mã. Người gọi mang phiên của Supabase Auth, mỗi email một tài khoản.
-- Email từng vào bằng Google thì tên và mật khẩu được gắn thêm vào đúng tài khoản đó.
create or replace function public.q_signup(name text, pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g uuid := auth.uid(); u quay.users; uid bigint; e text := quay.wrong(name, pass); begin
  if g is null or not exists (select 1 from auth.users a where a.id = g and a.email_confirmed_at is not null) then return jsonb_build_object('error', 'Chưa xác nhận được email. Gửi mã lại nhé.'); end if;
  if e is not null then return jsonb_build_object('error', e); end if;
  if quay.tired('mở ' || g, 10) then return jsonb_build_object('error', 'Bạn thử quá nhiều lần. Đợi 10 phút rồi thử lại.'); end if;
  select * into u from quay.users x where x.gid = g;
  if u.hash is not null then return jsonb_build_object('error', format('Email này đã có tài khoản, tên đăng nhập là %s. Qua mục Đăng nhập để vào nhé.', u.name)); end if;
  begin
    insert into quay.users(name, hash, gid) values (q_signup.name, extensions.crypt(pass, extensions.gen_salt('bf', 9)), g)
      on conflict (gid) do update set name = excluded.name, hash = excluded.hash where quay.users.hash is null returning id into uid;
  exception when unique_violation then return jsonb_build_object('error', 'Tên này đã có người dùng. Chọn tên khác nhé.'); end;
  if uid is null then return jsonb_build_object('error', 'Email này đã có tài khoản.'); end if;
  return quay.enter(uid); end $$;

create or replace function public.q_login(name text, pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u quay.users; h text; begin
  if quay.tired('vào ' || quay.ip(), 30) or quay.tired('tên ' || left(lower(coalesce(name, '')), 20), 20) then return jsonb_build_object('error', 'Bạn thử quá nhiều lần. Đợi 10 phút rồi thử lại.'); end if;
  select * into u from quay.users x where lower(x.name) = lower(q_login.name);
  h := extensions.crypt(left(coalesce(pass, ''), 100), coalesce(u.hash, '$2a$09$abcdefghijklmnopqrstuuWc0nPq0V3s1dGqT1eJbXo1m6y0y3n2K')); -- luôn băm để thời gian trả lời không lộ tên có tồn tại hay không
  if u.id is null or u.hash is null or h is distinct from u.hash then return jsonb_build_object('error', 'Sai tên đăng nhập hoặc mật khẩu.'); end if;
  delete from quay.hits where k = 'tên ' || lower(u.name);
  return quay.enter(u.id); end $$;

-- Đăng nhập Google: đổi phiên của Supabase Auth lấy phiên của game. Không chép tên thật hay email sang bảng của game.
create or replace function public.q_auth() returns jsonb language plpgsql security definer set search_path = '' as $$
declare g uuid := auth.uid(); id0 bigint; begin
  if g is null or not exists (select 1 from auth.identities i where i.user_id = g and i.provider = 'google') then return jsonb_build_object('error', 'Chưa đăng nhập được bằng Google. Thử lại nhé.'); end if;
  if quay.tired('ngoài ' || g, 30) then return jsonb_build_object('error', 'Bạn thử quá nhiều lần. Đợi 10 phút rồi thử lại.'); end if;
  insert into quay.users(name, gid) values ('g_' || encode(extensions.gen_random_bytes(8), 'hex'), g) on conflict (gid) do nothing;
  select id into id0 from quay.users where gid = g;
  return quay.enter(id0); end $$;

create or replace function public.q_logout(token text) returns void language sql security definer set search_path = '' as $$
  delete from quay.sessions s where s.token = extensions.digest(coalesce(q_logout.token, ''), 'sha256') $$;

create or replace function public.q_me(token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('user', (select jsonb_build_object('id', id, 'name', case when hash is not null then name end, 'ext', hash is null) from quay.users where id = quay.who(token)), 'save', (select data from quay.saves where user_id = quay.who(token)), 'mail', (select mail from quay.settings)) $$;

create or replace function public.q_save(token text, save jsonb, card jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid bigint := quay.who(token); c jsonb := coalesce(card, '{}'); begin
  if uid is null then return jsonb_build_object('error', 'Bạn cần đăng nhập.', 'out', true); end if;
  if jsonb_typeof(save) is distinct from 'object' or length(save::text) > 200000 then return jsonb_build_object('error', 'Bản lưu không hợp lệ.'); end if;
  insert into quay.saves(user_id, data) values (uid, save) on conflict (user_id) do update set data = excluded.data, updated = now();
  insert into quay.players as p values (uid, coalesce(nullif(left(trim(c ->> 'nick'), 16), ''), (select left(u.name, 16) from quay.users u where id = uid)),
      quay.num(c, 'face', 20), quay.num(c, 'story', 20000), quay.num(c, 'endless', 1000000), quay.num(c, 'streak', 9999), quay.num(c, 'nights', 7), quay.num(c, 'endings', 4), quay.num(c, 'duo', 1000000), left(coalesce(c ->> 'mate', ''), 16))
    on conflict (user_id) do update set nick = excluded.nick, face = excluded.face, story = excluded.story, endless = greatest(p.endless, excluded.endless), streak = greatest(p.streak, excluded.streak),
      nights = excluded.nights, endings = excluded.endings, mate = case when excluded.duo >= p.duo then excluded.mate else p.mate end, duo = greatest(p.duo, excluded.duo);
  return '{}'; end $$;

create or replace function public.q_top(kind text, token text default null) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(r) - 's' order by r.s desc), '[]') from (
    select p.user_id id, nick, face, story, endless, streak, nights, endings, duo, mate, p.user_id is not distinct from quay.who(token) me,
      case kind when 'endless' then endless when 'duo' then duo else story end s
    from quay.players p where case kind when 'endless' then endless when 'duo' then duo else story end > 0 order by s desc limit 50) r $$;

create or replace function public.q_notes(week int, token text default null) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(r)), '[]') from (
    select n.id, n.sign, n.act, coalesce(p.nick, left(u.name, 16)) nick, n.user_id is not distinct from quay.who(token) me,
      (select count(*) from quay.votes v where v.note_id = n.id and v.v > 0) saved, (select count(*) from quay.votes v where v.note_id = n.id and v.v < 0) hurt
    from quay.notes n join quay.users u on u.id = n.user_id left join quay.players p on p.user_id = n.user_id
    where n.week = q_notes.week order by random() limit 200) r $$;

create or replace function public.q_note(token text, week int, sign text, act text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid bigint := quay.who(token); w int := floor((extract(epoch from now()) / 86400 + 7 / 24.0 + 3) / 7); begin
  if uid is null then return jsonb_build_object('error', 'Bạn cần đăng nhập.', 'out', true); end if;
  if sign is null or act is null or sign not in ('nonla','scarf','flower','glasses') or act not in ('give','refuse','bell') or week is null or abs(week - w) > 1 then return jsonb_build_object('error', 'Lời để lại không hợp lệ.'); end if;
  delete from quay.notes n where n.user_id = uid and n.week = q_note.week and n.sign = q_note.sign and n.act <> q_note.act; -- đổi lời thì bỏ luôn lượt cứu/hại cũ
  insert into quay.notes(user_id, week, sign, act) values (uid, week, sign, act) on conflict do nothing;
  return '{}'; end $$;

create or replace function public.q_vote(token text, list jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid bigint := quay.who(token); begin
  if uid is null then return jsonb_build_object('error', 'Bạn cần đăng nhập.', 'out', true); end if;
  if jsonb_typeof(list) is distinct from 'array' then return '{}'; end if;
  insert into quay.votes as o (note_id, user_id, v)
    select distinct on (n.id) n.id, uid, case when x.e ->> 'v' like '-%' then -1 else 1 end
    from (select e from jsonb_array_elements(list) e limit 10) x join quay.notes n on n.id::text = x.e ->> 'id' where n.user_id <> uid
    on conflict (note_id, user_id) do update set v = excluded.v;
  return '{}'; end $$;

revoke all on all functions in schema quay from public, anon, authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('q_register','q_free','q_login','q_logout','q_me','q_save','q_top','q_notes','q_note','q_vote') loop
    execute format('revoke all on function %s from public', f); execute format('grant execute on function %s to anon, authenticated', f);
  end loop; end $$;
revoke all on function public.q_auth(), public.q_signup(text, text) from public, anon;
grant execute on function public.q_auth(), public.q_signup(text, text) to authenticated;
notify pgrst, 'reload schema';
