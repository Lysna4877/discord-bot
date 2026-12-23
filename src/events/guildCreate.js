const { Events, REST, Routes } = require('discord.js');
const config = require('../config');
const { addGuildId } = require('../utils/env');

module.exports = {
  name: Events.GuildCreate,
  // index.js truyền (guild, client) — dùng lại collection commands đã load sẵn
  async execute(guild, client) {
    // 1) Ghi GUILD_ID vào .env (tự động khi bot được mời vào server)
    try {
      addGuildId(guild.id);
      console.log(`[ENV] Đã thêm guild ${guild.id} vào GUILD_ID trong .env.`);
    } catch (error) {
      console.error('[ENV] Không thể cập nhật GUILD_ID trong .env:', error.message);
    }

    // 2) Tự đăng ký slash command cho server này (không phải chạy deploy:commands tay)
    try {
      const commands = client.commands.map((cmd) => cmd.data.toJSON());
      const rest = new REST().setToken(config.token());
      await rest.put(Routes.applicationGuildCommands(config.clientId(), guild.id), { body: commands });
      console.log(`[DEPLOY] Đã tự động đăng ký ${commands.length} slash command cho server "${guild.name}" (${guild.id}).`);
    } catch (error) {
      console.error(`[DEPLOY] Không thể đăng ký command cho server "${guild.name}":`, error.message);
    }
  },
};
