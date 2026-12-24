const { Events } = require('discord.js');
const { log } = require('../utils/audit');

module.exports = {
  name: Events.MessageUpdate,
  async execute(oldMessage, newMessage) {
    if (!newMessage.guild) return;
    if (oldMessage.content === newMessage.content) return; // chỉ quan tâm khi nội dung thay đổi
    if (newMessage.author?.bot) return; // bỏ qua tin nhắn của bot

    log(newMessage.guild, 'message.edited', {
      channelId: newMessage.channelId,
      channelName: newMessage.channel?.name ?? null,
      messageId: newMessage.id,
      userId: newMessage.author?.id ?? null,
      username: newMessage.author?.username ?? null,
      oldContent: oldMessage.content ? oldMessage.content.slice(0, 500) : null,
      newContent: newMessage.content ? newMessage.content.slice(0, 500) : null,
    });
  },
};
