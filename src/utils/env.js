const fs = require('node:fs');
const path = require('node:path');

const ENV_FILE = path.join(__dirname, '..', '..', '.env');

/** Đọc danh sách GUILD_ID hiện có trong .env (dạng "id1,id2,...") */
function readGuildIds() {
  let content = '';
  try {
    if (fs.existsSync(ENV_FILE)) content = fs.readFileSync(ENV_FILE, 'utf8');
  } catch {
    return [];
  }
  const line = content.split('\n').find((l) => l.startsWith('GUILD_ID='));
  if (!line) return [];
  return line
    .slice('GUILD_ID='.length)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function writeGuildIds(ids) {
  let content = '';
  try {
    if (fs.existsSync(ENV_FILE)) content = fs.readFileSync(ENV_FILE, 'utf8');
  } catch {
    content = '';
  }

  const newValue = `GUILD_ID=${ids.join(',')}`;
  if (content.includes('GUILD_ID=')) {
    content = content.replace(/^GUILD_ID=.*/m, newValue);
  } else {
    content = `${content.replace(/\s+$/, '')}\n\n${newValue}\n`;
  }
  fs.writeFileSync(ENV_FILE, content, 'utf8');
}

/** Thêm một guild ID vào .env (tránh trùng). Trả về danh sách sau khi cập nhật. */
function addGuildId(guildId) {
  const ids = readGuildIds();
  if (ids.includes(guildId)) return ids;
  ids.push(guildId);
  writeGuildIds(ids);
  return ids;
}

/** Xoá một guild ID khỏi .env. Trả về danh sách sau khi cập nhật. */
function removeGuildId(guildId) {
  const ids = readGuildIds().filter((id) => id !== guildId);
  writeGuildIds(ids);
  return ids;
}

module.exports = { readGuildIds, addGuildId, removeGuildId };
