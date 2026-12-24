const { Events } = require('discord.js');
const { log } = require('../utils/audit');

module.exports = {
  name: Events.MessageDelete,
  async execute(message) {
    if (!message.guild) return; // chỉ audit trong server
    if (message.author?.bot) return; // bỏ qua tin nhắn của bot (chạy audit liên hồi)

    // Tin nhắn trong cache thì lấy được nội dung; tin cũ không có nội dung
    const content = message.partial || !message.content ? null : message.content.slice(0, 500);

    log(message.guild, 'message.deleted', {
      channelId: message.channelId,
      channelName: message.channel?.name ?? null,
      messageId: message.id,
      userId: message.author?.id ?? null,
      username: message.author?.username ?? null,
      content,
    });
  },
};
