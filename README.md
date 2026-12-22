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
- `public/js/story.js`: cốt truyện, khách, nội quy
- `public/js/ghost.js`: hình ma quỷ
- `public/js/art.js`: nhân vật, cảnh, món đồ
- `public/js/game.js`: luật chơi và màn hình
- `supabase/schema.sql`: database cho bản miễn phí
- `public/js/config.js`: địa chỉ Supabase, để trống thì dùng `server.js`
- `public/js/vendor/supabase.js`: thư viện supabase-js 2.121.0, giấy phép MIT
- `public/js/duo.js`: phòng chơi hai người
- `public/js/tasks.js`: năm việc làm chung trong quầy
- `public/js/guide.js`: hướng dẫn cho người mới
- `public/js/audio.js`: nhạc nền và âm thanh
- `public/js/store.js`: lưu điểm
- `npm test`: kiểm tra từng khách có đúng một đáp án theo nội quy

## Âm thanh

Nhạc nền và tiếng động được tạo bằng WebAudio trong `public/js/audio.js`, không dùng tệp nhạc ngoài.
