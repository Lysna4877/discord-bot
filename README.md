# Discord Game Bot

Bot Discord (Node.js + discord.js v14) gồm các chức năng:

- **Chào mừng bằng DM** khi có thành viên mới vào server.
- **Auto-role**: tự gán role cho thành viên mới (cấu hình bằng ID role).
- **/ban**: ban vĩnh viễn (chỉ admin).
- **/tempban**: ban tạm thời, tự gỡ ban khi hết hạn (chỉ admin).
- **/unban**: gỡ ban một người dùng (có gợi ý từ danh sách ban, chỉ admin).
- **/lock** / **/unlock**: khoá/mở khoá kênh text hoặc voice (chỉ admin).
- **/channel-perms**: cài đặt permission cho role/@everyone hoặc user riêng trên kênh text & voice (chỉ admin).
- **Audit log**: ghi lại các sự kiện trong server (xóa/sửa tin nhắn, vào/rời server, đổi role, hành động moderation...) vào `data/audit/` và xem nhanh bằng `/audit`.

## 1) Yêu cầu

- Node.js **18.17+** (khuyến nghị 20+)
- Một Discord bot application (token)

## 2) Tạo bot & lấy token

1. Vào <https://discord.com/developers/applications> → **New Application**.
2. Vào mục **Bot** → **Reset Token** → copy token.
3. Bật **Privileged Gateway Intents** (trong trang Bot):
   - **SERVER MEMBERS INTENT** ✅ (bắt buộc cho welcome DM + auto-role + log vào/rời server)
   - **MESSAGE CONTENT INTENT** ✅ (bắt buộc để audit log ghi nội dung tin nhắn bị xóa/sửa)
4. Mời bot vào server:
   - **OAuth2 → URL Generator**
   - Scopes: `bot`, `applications.commands`
   - Bot permissions tối thiểu: `Manage Roles`, `Ban Members`, `Manage Channels`, `Send Messages`, `Embed Links`, `View Channels`
   - **Bắt buộc cho các lệnh điều hành** (`/ban`, `/tempban`, `/unban`, `/lock`, `/unlock`, `/channel-perms`): cấp quyền **Administrator** cho role của bot (hoặc đặt bot làm chủ server). Khi thiếu quyền, bot sẽ báo lỗi ephemeral "Bot cần quyền Administrator" và log cảnh báo khi khởi động.
   - Mở URL tạo ra để mời bot.

> Lưu ý: role của bot phải **cao hơn** role auto-role bạn muốn gán, và bot cần quyền tương ứng.

## 3) Cài đặt

```bash
npm install
```

Tạo file `.env` từ mẫu:

```bash
copy .env.example .env
```

Điền các giá trị trong `.env`:

```env
DISCORD_TOKEN=...      # Bot token
CLIENT_ID=...          # Application ID (trang General Information)
GUILD_ID=...           # (tuỳ chọn) ID server để đăng ký command nhanh khi dev
                       # Hỗ trợ nhiều ID phân tách bằng dấu phẩy: "id1,id2"
                       # Có thể bỏ trống: bot tự thêm/xoá khi vào/rời server

AUTO_ROLE_ID=...       # ID role tự gán khi member mới vào
ADMIN_ROLE_ID=...      # ID role được phép dùng /ban /tempban /lock /unlock
```

**Cách lấy ID (role/channel/guild):** Bật *Developer Mode* trong Discord (Settings → Advanced → Developer Mode), sau đó chuột phải → *Copy ID*.

## 4) Đăng ký slash command

Chạy 1 lần (và mỗi khi bạn thêm/sửa định nghĩa command):

```bash
npm run deploy:commands
```

- Nếu có `GUILD_ID`: command xuất hiện gần như ngay lập tức (khuyên dùng khi dev).
- Nếu bỏ trống `GUILD_ID`: đăng ký global, có thể mất tối đa ~1 giờ để hiện.
- `GUILD_ID` hỗ trợ **nhiều ID phân tách bằng dấu phẩy** (ví dụ `111,222`).

### Tự động quản lý GUILD_ID

Bot **tự động ghi / xoá** `GUILD_ID` trong file `.env` khi thay đổi server, bạn không cần điền tay:

- **Khi bot được thêm vào server mới** (event `guildCreate`): tự thêm `GUILD_ID` vào `.env` **và tự đăng ký slash command cho server đó luôn** (không phải chạy `deploy:commands`).
- **Khi bot bị gỡ khỏi server** (event `guildRemove`): tự xoá `GUILD_ID` khỏi `.env`.
- **Khi bot khởi động lại** (event `ready`): tự bổ sung ID của các server mà bot đã có sẵn nhưng `.env` chưa ghi.

> Lưu ý: nếu bot hoạt động trên hosting không cho ghi file (chỉ đọc), các bước tự động `.env` sẽ log lỗi và bỏ qua, nhưng bot vẫn chạy bình thường.

## 5) Chạy bot

```bash
npm start
```

## 6) Các lệnh

- `/ping` — kiểm tra bot.
- `/ban user:<@user> reason:<lý do> delete_days:<0-7>` — ban vĩnh viễn.
- `/tempban user:<@user> duration:<30m|2h|1d|1d2h30m> reason:<lý do>` — ban tạm thời (tối đa 7 ngày). Bot sẽ tự gỡ ban khi hết hạn (kể cả sau khi restart, nhờ lưu vào `data/tempbans.json`).
- `/unban user:<tên/ID> reason:<lý do>` — gỡ ban; ô `user` có autocomplete gợi ý từ danh sách ban (dọn luôn lịch tempban nếu có).
- `/lock channel:<#kênh> reason:<lý do>` — khoá kênh text hoặc voice (mặc định kênh hiện tại).
- `/unlock channel:<#kênh> reason:<lý do>` — mở khoá kênh.
- `/channel-perms channel:<#kênh> role:<@role> member:<@user> <quyền>:allow|deny|inherit` — cài đặt permission cho role (mặc định `@everyone`) hoặc riêng user trên kênh text **và** voice. Các quyền có thể chọn:
  - Text: `view`, `send_messages`, `embeds`, `files`, `reactions`, `threads`, `mentions`
  - Voice: `connect`, `speak`, `moderate`, `request_speak`, `priority_speak`, `vad`

  Ví dụ: `/channel-perms channel:#voice-chat role:@Member connect:allow speak:allow` hoặc `/channel-perms channel:#general member:@Someone send_messages:deny`.
- `/audit event:<loại> limit:<1-50>` — xem audit log gần nhất của server (lọc theo loại sự kiện nếu cần). Dữ liệu được ghi vào `data/audit/audit-YYYY-MM-DD.jsonl`.

**Quyền dùng lệnh ban/lock/audit:** người thực thi phải có quyền **Administrator** của Discord, hoặc có role trùng `ADMIN_ROLE_ID`. Ngoài ra, **chính bot cũng phải có quyền Administrator** (hoặc là chủ server) trong guild đó — thiếu quyền thì các lệnh điều hành trả về thông báo ephemeral và bot log `[WARN]` khi khởi động.

## 7) Chạy trên VPS (gợi ý)

Dùng process manager như `pm2`:

```bash
npm install -g pm2
pm2 start src/index.js --name discord-game-bot
pm2 save
pm2 startup
```

## Cấu trúc thư mục

```text
src/
  index.js                 # entrypoint
  deploy-commands.js       # đăng ký slash command
  config.js                # đọc .env
  commands/
    audit.js
    ban.js
    channel-perms.js
    lock.js
    ping.js
    tempban.js
    unban.js
    unlock.js
  events/
    guildCreate.js         # tự ghi GUILD_ID + tự đăng ký command khi vào server mới
    guildMemberAdd.js      # welcome DM + auto-role
    guildMemberRemove.js
    guildMemberUpdate.js
    guildRemove.js         # tự xoá GUILD_ID khi bị gỡ khỏi server
    interactionCreate.js
    messageBulkDelete.js
    messageDelete.js
    messageUpdate.js
    ready.js
    roleUpdate.js
    userUpdate.js
  utils/
    audit.js
    duration.js
    env.js                 # đọc/ghi GUILD_ID trong .env
    permissions.js
    tempban-scheduler.js
    tempban-store.js
```

## Ghi chú

- **DM chào mừng** có thể thất bại nếu người dùng tắt DM từ server lạ — bot sẽ bỏ qua và ghi log, không crash.
- **Tempban** lưu vào `data/tempbans.json` để tồn tại qua lần restart. Nếu bạn xoá file này, các lịch gỡ ban đang chờ sẽ mất.
- **Audit log** lưu theo ngày tại `data/audit/audit-YYYY-MM-DD.jsonl` (định dạng JSONL). Không commit thư mục `data/` (đã có trong `.gitignore`).
- Để audit tin nhắn bị xóa/sửa có nội dung, bot cần intent **MESSAGE CONTENT INTENT** (đã bật ở Developer Portal) và `GuildMessages` + `MessageContent` (đã cấu hình trong code).
- Đừng commit file `.env` (đã có trong `.gitignore`).
