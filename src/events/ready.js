const { Events, PermissionFlagsBits } = require('discord.js');
const { scheduleAllPending } = require('../utils/tempban-scheduler');
const { addGuildId, readGuildIds } = require('../utils/env');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`Bot đã sẵn sàng: ${client.user.tag}`);
    console.log(`Đang phục vụ ${client.guilds.cache.size} server.`);

    // Tự bổ sung GUILD_ID vào .env cho các server mà bot đã có sẵn (bot vừa khởi động lại)
    const known = readGuildIds();
    const missing = [...client.guilds.cache.values()].filter((g) => !known.includes(g.id));
    for (const g of missing) {
      addGuildId(g.id);
      console.log(`[ENV] Đã bổ sung guild ${g.id} ("${g.name}") vào GUILD_ID trong .env.`);
    }

    // Cảnh báo các server nơi bot thiếu quyền Administrator (lệnh điều hành sẽ không chạy được)
    for (const guild of client.guilds.cache.values()) {
      const me = guild.members.me;
      if (!me) continue;
      const hasAdmin =
        guild.ownerId === me.id || me.permissions.has(PermissionFlagsBits.Administrator);
      if (!hasAdmin) {
        console.warn(
          `[WARN] Bot thiếu quyền Administrator trong server "${guild.name}" (${guild.id}). ` +
            'Các lệnh /ban /tempban /unban /lock /unlock /channel-perms sẽ không hoạt động ở đó.'
        );
      }
    }

    // Nạp lại các tempban đang chờ (phòng trường hợp bot restart)
    scheduleAllPending(client);
  },
};
