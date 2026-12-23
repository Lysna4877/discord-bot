# Chính sách Quyền riêng tư (Privacy Policy)

_Cập nhật lần cuối: 2026-04-09_

Chính sách này mô tả cách bot Discord **Discord Game Bot** ("Bot") xử lý dữ liệu khi được sử dụng trong server Discord.

## 1. Dữ liệu Bot xử lý

Bot có thể xử lý các loại dữ liệu sau để thực hiện chức năng:

- **ID Discord**: ID người dùng, ID server (guild), ID kênh, ID role, ID tin nhắn tương tác — dùng cho các chức năng chào mừng, auto-role, kiểm tra quyền, ban/tempban, khoá/mở khoá kênh.
- **Thông tin hồ sơ Discord công khai trong ngữ cảnh server**: tên người dùng/tag, avatar (để hiển thị trong tin nhắn chào mừng/log nội bộ).
- **Nội dung lệnh do admin cung cấp**: lý do ban, thời lượng tempban, lý do khoá kênh.
- **Nhật ký kỹ thuật (logs)**: thông tin lỗi/vận hành cơ bản trong console để xử lý sự cố.

## 2. Dữ liệu Bot lưu trữ

Bot lưu trữ tối thiểu trên máy chủ nơi Bot chạy:

- **Bản ghi tempban** (tệp `data/tempbans.json`): guild ID, user ID, user tag, channel ID, lý do, thời lượng, thời điểm gỡ ban, thời điểm tạo, ID người thực hiện lệnh. Dữ liệu này được dùng để tự động gỡ ban khi hết hạn (kể cả sau khi Bot khởi động lại) và được xoá khỏi tệp khi lệnh gỡ ban hoàn tất hoặc bản ghi không còn cần thiết.

Bot **không** lưu trữ nội dung tin nhắn riêng tư của người dùng ngoài các tương tác lệnh cần thiết cho chức năng nêu trên.

## 3. Mục đích sử dụng dữ liệu

Dữ liệu chỉ được dùng để:
- Cung cấp và vận hành các chức năng của Bot.
- Thực thi quản trị server theo lệnh của admin (ban/lock/auto-role).
- Gỡ lỗi và đảm bảo an toàn vận hành.

## 4. Chia sẻ dữ liệu

Bot không bán dữ liệu người dùng. Dữ liệu chỉ được chia sẻ trong các trường hợp sau:
- **Discord**: Bot hoạt động trên nền tảng Discord và gửi/nhận dữ liệu thông qua API Discord theo chức năng.
- **Trong server của bạn**: thông báo (ví dụ thông báo gỡ ban) được gửi vào kênh Discord mà bạn cấu hình.
- **Khi có yêu cầu pháp lý hợp lệ**: nếu pháp luật yêu cầu.

## 5. Bảo mật

Chúng tôi áp dụng các biện pháp hợp lý để bảo vệ dữ liệu (ví dụ: lưu token/secret trong biến môi trường). Tuy nhiên, không có phương thức truyền tải/lưu trữ điện tử nào an toàn tuyệt đối.

## 6. Lưu giữ và xoá dữ liệu

- Bản ghi tempban được giữ cho đến khi thời hạn ban kết thúc và Bot xử lý xong việc gỡ ban (hoặc đến khi quản trị viên xoá thủ công).
- Log vận hành có thể tồn tại trên máy chủ theo cấu hình của hệ thống lưu log.
- Quản trị viên máy chủ chạy Bot có thể xoá tệp dữ liệu cục bộ (`data/tempbans.json`) khi cần.

## 7. Quyền và yêu cầu của người dùng

Nếu bạn có câu hỏi về dữ liệu liên quan đến Bot, hoặc muốn yêu cầu xem/xoá dữ liệu mà Bot lưu trữ (nếu có), hãy liên hệ quản trị viên server hoặc chủ sở hữu ứng dụng Bot. Lưu ý rằng một số dữ liệu nằm trên nền tảng Discord và chịu chính sách của Discord.

## 8. Discord

Việc sử dụng Bot cũng chịu sự điều chỉnh của các chính sách của Discord:
- [Discord Terms of Service](https://discord.com/terms)
- [Discord Privacy Policy](https://discord.com/privacy)

## 9. Thay đổi chính sách

Chúng tôi có thể cập nhật chính sách này theo thời gian. Phiên bản mới sẽ được công bố tại URL chứa tài liệu này với ngày cập nhật mới.

## 10. Liên hệ

Nếu có câu hỏi về chính sách này, vui lòng liên hệ quản trị viên server nơi Bot đang hoạt động hoặc chủ sở hữu ứng dụng Bot.
