const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder().setName('ping').setDescription('Kiểm tra bot có đang hoạt động không'),
  async execute(interaction) {
    const sent = await interaction.reply({ content: 'Đang ping...', fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    await interaction.editReply(`Pong! Độ trễ: ${latency}ms | API: ${Math.round(interaction.client.ws.ping)}ms`);
  },
};
