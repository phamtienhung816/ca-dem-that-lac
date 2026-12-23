# Ca đêm thất lạc

Chơi ngay: https://phamtienhung816.github.io/ca-dem-that-lac/

Game kinh dị quy tắc chạy trên trình duyệt. Bạn trực đêm ở quầy thất lạc của một bến xe: đối chiếu phiếu với sổ, soi đèn tìm ma quỷ giả làm khách, và tìm ra dòng nội quy nào là giả. Chơi một mình hoặc hai người.

## Chạy trên máy

Cần Node.js 22.5 trở lên. Không cần cài thêm thư viện nào.

    npm start

Mở http://localhost:3000. Cơ sở dữ liệu SQLite được tạo ở `data/game.db`.

| Biến môi trường | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | 3000 | Cổng máy chủ |
| `DB_FILE` | data/game.db | Nơi lưu cơ sở dữ liệu |
| `SECURE_COOKIE` | trống | Đặt `1` khi chạy sau HTTPS |
| `TRUST_PROXY` | trống | Đặt `1` khi máy chủ đứng sau proxy của nhà cung cấp, để giới hạn số lần thử theo đúng địa chỉ người chơi |

## Điều khiển

Màn chơi là quầy 3D góc nhìn người thứ nhất. Mọi thứ đều bấm hoặc chạm thẳng vào được.

| Phím | Việc |
|---|---|
| `W` `A` `S` `D`, kéo chuột | Đi, nhìn quanh |
| `F` | Vào kho, về quầy |
| `E`, `Q` | Cầm hoặc đưa đồ, đặt xuống |
| `R` | Mở nội quy. Đồng hồ vẫn chạy |
| `C` | Giơ phiếu và sổ |
| `L` | Soi đèn, tốn 1 pin |
| `1` `2` `3` | Trả đồ, từ chối, bấm chuông |

Trên điện thoại: vuốt để nhìn, giữ nút để đi. Máy không có WebGL 2 thì tự chuyển sang quầy vẽ 2D.

## Đưa lên mạng miễn phí: GitHub Pages + Supabase

GitHub Pages phát trang game (thư mục `public/`). Supabase giữ tài khoản, điểm và phòng hai người.

1. Tạo project ở supabase.com, mở **SQL Editor**, dán cả tệp `supabase/schema.sql` rồi bấm **Run**.
2. Lấy Project URL và khoá **publishable** của project, điền vào `public/js/config.js`. Khoá này được phép công khai. Không dán khoá secret hay `service_role`.
3. Đưa nội dung thư mục `public/` lên GitHub Pages. Repo này dùng nhánh `gh-pages`, cập nhật bằng:

       git subtree split --prefix public -b gh-pages
       git push origin gh-pages

Mỗi lần cập nhật, tăng số `?v=` của các tệp trong `public/index.html`, để trình duyệt không trộn bản mới với bản cũ còn lưu.

Muốn chạy bằng `server.js` thay cho Supabase thì để trống `url` và `key` trong `public/js/config.js`.

Trình duyệt không đọc được bảng nào trực tiếp, chỉ gọi được các hàm `q_...` trong `schema.sql`. Mật khẩu được băm ở trình duyệt trước khi gửi, database băm thêm bằng bcrypt.

Project Supabase miễn phí tự tạm dừng khi khoảng một tuần không ai chơi. Khi đó game vẫn chơi một mình được; mở trang quản lý Supabase và bấm khôi phục là chạy lại, dữ liệu còn nguyên.

## Đăng nhập bằng Google, xác nhận email khi tạo tài khoản

Hai phần này chỉ có ở bản Supabase, miễn phí, và tắt sẵn cho tới khi cài xong các bước dưới. Đăng nhập thì dùng Google hoặc tên với mật khẩu. Tạo tài khoản thì phải nhập đúng mã gửi tới email. Client Secret và mật khẩu ứng dụng chỉ dán vào trang quản lý Supabase, không đưa vào repo.

**Địa chỉ quay về.** Supabase, **Authentication → URL Configuration**: đặt **Site URL** và thêm vào **Redirect URLs** đúng địa chỉ trang game, ví dụ `https://phamtienhung816.github.io/ca-dem-that-lac/`.

**Google**

1. Ở console.cloud.google.com, tạo project, mở **Google Auth Platform**, chọn đối tượng **External**, rồi chuyển sang **In production** để ai cũng đăng nhập được.
2. **Clients → Create client → Web application**. Authorized JavaScript origins: `https://phamtienhung816.github.io`. Authorized redirect URIs: `https://<mã project>.supabase.co/auth/v1/callback`.
3. Supabase, **Authentication → Sign In / Providers → Google**: bật lên, dán Client ID và Client Secret. Nút **Tiếp tục với Google** tự hiện trong game.

**Mã xác nhận qua email**

1. Hộp thư có sẵn của Supabase chỉ gửi cho thành viên của project, nên cần một hộp thư riêng để gửi. Một Gmail mới lập cho game là đủ: bật xác minh 2 bước, rồi tạo mật khẩu ứng dụng ở myaccount.google.com/apppasswords. Người chơi sẽ thấy địa chỉ này.
2. Supabase, **Authentication → Emails → SMTP Settings**: host `smtp.gmail.com`, port `465`, username và sender là địa chỉ Gmail đó, password là mật khẩu ứng dụng.
3. **Authentication → Emails → Templates**: ở cả hai mẫu **Confirm sign up** và **Magic link or OTP**, thay nội dung bằng:

       <h2>Ca Đêm Thất Lạc</h2>
       <p>Mã vào game của bạn:</p>
       <p style="font-size:30px;letter-spacing:6px"><b>{{ .Token }}</b></p>
       <p>Không phải bạn yêu cầu thì cứ bỏ qua email này.</p>

4. Chạy câu này trong **SQL Editor**. Từ lúc đó không có mã thì không tạo được tài khoản, không cần đưa lại trang game:

       update quay.settings set mail = true;

Mỗi email một tài khoản. Email đã vào bằng Google mà tạo thêm tên và mật khẩu thì vẫn là tài khoản cũ. Email nằm trong phần Auth của Supabase, không chép sang bảng của game, người chơi khác chỉ thấy tên trên thẻ.

## Đưa lên mạng bằng máy chủ riêng

Dùng dịch vụ chạy được Node hoặc Docker và có ổ đĩa lưu lâu dài. Trỏ `DB_FILE` vào ổ đĩa đó, đặt `SECURE_COOKIE=1` và `TRUST_PROXY=1`. Chỉ chạy một bản máy chủ: phòng chơi hai người nằm trong bộ nhớ của tiến trình.

    docker build -t ca-dem-that-lac .
    docker run -p 3000:3000 -v quay:/app/data ca-dem-that-lac

## Chơi hai người

1. Một người bấm **Chơi hai người**, **Mở phòng mới**, rồi gửi link mời hoặc đọc mã 5 ký tự.
2. Người kia mở link hoặc nhập mã. Người mở phòng chọn đêm và bấm **Bắt đầu ca**.
3. Người ngoài quầy thấy mặt khách, bàn tay, phiếu. Người trong kho có sổ, nội quy và camera. Hai người chọn giống nhau thì mới tính.

Không cần tài khoản để vào phòng. Đăng nhập thì điểm mới lên bảng xếp hạng.
Mất mạng thì ca tạm dừng và tự nối lại. Phòng đóng sau 10 phút không còn ai, hoặc khi máy chủ khởi động lại.

Chơi thử trên cùng mạng Wi-Fi: chạy `npm start`, rồi máy kia mở `http://<địa chỉ IP của máy này>:3000`.

## Đăng nhập và lưu điểm

- Tên đăng nhập và mật khẩu do máy chủ quản lý. Mật khẩu băm bằng scrypt, phiên nằm trong cookie HttpOnly.
- Chưa đăng nhập vẫn chơi được, tiến trình nằm trong trình duyệt và được chuyển lên khi đăng nhập.
- Bảng xếp hạng tin điểm do trình duyệt gửi lên. Muốn tổ chức giải có thưởng thì phải tính lại điểm ở máy chủ.

## Cấu trúc

- `server.js`: máy chủ, tài khoản, cơ sở dữ liệu
- `public/js/story.js`: cốt truyện, khách, nội quy. `{ten}` trong lời thoại là tên trên thẻ của người chơi
- `public/js/shift.js`: giờ nhận khách, mục tiêu doanh thu, pin và tiền thưởng của từng đêm
- `public/js/game.js`: luật chơi và màn hình
- `public/js/world.js`: khung hình 3D dùng chung cho mọi màn
- `public/js/counter3d.js`: màn chơi 3D: đi lại, cầm đồ, soi đèn
- `public/js/room3d.js`: sảnh, sân mưa, kho và kệ đồ
- `public/js/station3d.js`: bến xe, nền của bảng chấm công và quầy
- `public/js/items3d.js`: món đồ thất lạc trên kệ
- `public/js/people3d.js`, `public/js/props3d.js`: khách và đồ dùng trên quầy
- `public/css/desk.css`: giao diện phủ trên quầy 3D
- `public/js/art.js`, `public/js/ghost.js`: tranh 2D, hình ma quỷ
- `supabase/schema.sql`: database cho bản miễn phí
- `public/js/config.js`: địa chỉ Supabase, để trống thì dùng `server.js`
- `public/js/vendor/`: supabase-js 2.121.0 và three.js r170, đều giấy phép MIT
- `public/js/duo.js`: phòng chơi hai người
- `public/js/tasks.js`: năm việc làm chung trong quầy
- `public/js/guide.js`: hướng dẫn cho người mới
- `public/js/audio.js`: nhạc nền và âm thanh
- `public/js/store.js`: lưu điểm
- `npm test`: kiểm tra đáp án của từng khách, tên người chơi, giờ, pin và ví tiền. In ra bảng cân bằng bảy đêm

## Âm thanh

Nhạc nền và tiếng động được tạo bằng WebAudio trong `public/js/audio.js`, không dùng tệp nhạc ngoài.
