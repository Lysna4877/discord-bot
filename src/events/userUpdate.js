const { Events } = require('discord.js');
const { log } = require('../utils/audit');

module.exports = {
  name: Events.UserUpdate,
  async execute(oldUser, newUser, client) {
    if (newUser.bot) return; // bỏ qua bot

    const changes = {};
    if (oldUser.username !== newUser.username) {
      changes.username = { from: oldUser.username, to: newUser.username };
    }
    if (oldUser.displayAvatarURL() !== newUser.displayAvatarURL()) {
      changes.avatar = 'thay đổi';
    }
    if (oldUser.bannerColor !== newUser.bannerColor) {
      changes.banner = 'thay đổi';
    }
    if (Object.keys(changes).length === 0) return;

    // Đổi tên là ở cấp tài khoản; ghi cho từng server mà bot có chung với user
    // để /audit (lọc theo guild) có thể hiển thị.
    let logged = false;
    for (const guild of client.guilds.cache.values()) {
      const member = guild.members.cache.get(newUser.id);
      if (member) {
        log(guild, 'user.renamed', {
          userId: newUser.id,
          ...changes,
        });
        logged = true;
      }
    }

    // Fallback nếu không thấy member trong cache (hiếm)
    if (!logged && client.guilds.cache.size > 0) {
      // Không ghi guildId null vì /audit lọc theo guild; bỏ qua thay vì ghi mồ côi.
      console.log(`[AUDIT] Bỏ qua user.renamed cho ${newUser.id}: không tìm thấy guild chung trong cache.`);
    }
  },
};
