const { Events } = require('discord.js');
const { log } = require('../utils/audit');

module.exports = {
  name: Events.MessageBulkDelete,
  async execute(messages) {
    const first = messages.first();
    const guild = first?.guild;
    if (!guild) return;

    // Log nội dung từng tin (truncated) để truy vết; giới hạn 50 tin để không nặng file
    const details = [...messages.values()]
      .filter((m) => !m.author?.bot)
      .slice(0, 50)
      .map((m) => ({
        messageId: m.id,
        userId: m.author?.id ?? null,
        username: m.author?.username ?? null,
        content: m.partial || !m.content ? null : m.content.slice(0, 300),
      }));

    log(guild, 'message.bulk_deleted', {
      channelId: first.channelId,
      channelName: messages.first()?.channel?.name ?? null,
      count: messages.size,
      messages: details,
    });
  },
};
