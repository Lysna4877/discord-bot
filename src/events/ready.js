const { Events } = require('discord.js');
const { scheduleAllPending } = require('../utils/tempban-scheduler');

module.exports = {
  name: Events.ClientReady,
  once: true,
  execute(client) {
    console.log(`Bot đã sẵn sàng: ${client.user.tag}`);
    console.log(`Đang phục vụ ${client.guilds.cache.size} server.`);

    // Nạp lại các tempban đang chờ (phòng trường hợp bot restart)
    scheduleAllPending(client);
  },
};
