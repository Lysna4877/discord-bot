const { Events, MessageFlags } = require('discord.js');

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction) {
    if (!interaction.isChatInputCommand() && !interaction.isAutocomplete()) return;

    const command = interaction.client.commands.get(interaction.commandName);
    if (!command) {
      console.error(`Không tìm thấy command: ${interaction.commandName}`);
      return;
    }

    try {
      if (interaction.isAutocomplete()) {
        if (typeof command.autocomplete === 'function') {
          await command.autocomplete(interaction);
        }
        return;
      }

      await command.execute(interaction);
    } catch (error) {
      console.error(`Lỗi khi thực thi /${interaction.commandName}:`, error);
      const payload = { content: 'Đã xảy ra lỗi khi thực thi lệnh này.', flags: MessageFlags.Ephemeral };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(payload).catch(() => {});
      } else {
        await interaction.reply(payload).catch(() => {});
      }
    }
  },
};
