const { Events } = require('discord.js');
const { removeGuildId } = require('../utils/env');

module.exports = {
  name: Events.GuildRemove,
  execute(guild) {
    // Bot bị gỡ khỏi server -> xoá guild ID khỏi GUILD_ID trong .env
    try {
      removeGuildId(guild.id);
      console.log(`[ENV] Đã xoá guild ${guild.id} khỏi GUILD_ID trong .env (bot bị gỡ khỏi "${guild.name}").`);
    } catch (error) {
      console.error('[ENV] Không thể cập nhật GUILD_ID trong .env:', error.message);
    }
  },
};
