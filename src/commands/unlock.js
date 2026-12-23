const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
  ChannelType,
} = require('discord.js');
const { isPrivileged, botHasAdmin } = require('../utils/permissions');
const { log: auditLog } = require('../utils/audit');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('Mở khoá một kênh voice hoặc text (chỉ admin)')
    .addChannelOption((opt) =>
      opt
        .setName('channel')
        .setDescription('Kênh cần mở khoá (mặc định: kênh hiện tại)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildVoice)
        .setRequired(false)
    )
    .addStringOption((opt) => opt.setName('reason').setDescription('Lý do mở khoá').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction) {
    if (!isPrivileged(interaction.member)) {
      return interaction.reply({
        content: 'Bạn không có quyền dùng lệnh này (cần role admin được cấu hình hoặc quyền Administrator).',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (!botHasAdmin(interaction.guild)) {
      return interaction.reply({
        content: 'Bot cần quyền **Administrator** trên server này để thực hiện lệnh unlock. Hãy cấp quyền Administrator cho bot trước.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const channel = interaction.options.getChannel('channel') || interaction.channel;
    const reason = interaction.options.getString('reason') || `Mở khoá bởi ${interaction.user.tag}`;

    if (!channel || !('permissionOverwrites' in channel)) {
      return interaction.reply({ content: 'Kênh không hợp lệ hoặc không hỗ trợ mở khoá.', flags: MessageFlags.Ephemeral });
    }

    const me = interaction.guild.members.me;
    if (!channel.permissionsFor(me)?.has(PermissionFlagsBits.ManageChannels)) {
      return interaction.reply({
        content: 'Bot thiếu quyền **Manage Channels** trong kênh này.',
        flags: MessageFlags.Ephemeral,
      });
    }

    try {
      if (channel.type === ChannelType.GuildVoice) {
        // Mở khoá voice: trả về trạng thái mặc định (null = kế thừa)
        await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
          Connect: null,
        }, { reason });

        auditLog(interaction.guild, 'channel.unlocked', {
          channelId: channel.id,
          channelName: channel.name,
          channelType: 'voice',
          reason,
          executorId: interaction.user.id,
          executorTag: interaction.user.tag,
        });

        return interaction.reply({ content: `🔓 Đã mở khoá kênh voice **${channel.name}**. Lý do: ${reason}` });
      }

      await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
        SendMessages: null,
        SendMessagesInThreads: null,
        CreatePublicThreads: null,
        CreatePrivateThreads: null,
        AddReactions: null,
      }, { reason });

      auditLog(interaction.guild, 'channel.unlocked', {
        channelId: channel.id,
        channelName: channel.name,
        channelType: 'text',
        reason,
        executorId: interaction.user.id,
        executorTag: interaction.user.tag,
      });

      return interaction.reply({ content: `🔓 Đã mở khoá kênh **${channel.name}**. Lý do: ${reason}` });
    } catch (error) {
      console.error('Lỗi unlock:', error);
      return interaction.reply({ content: `Không thể mở khoá kênh: ${error.message}`, flags: MessageFlags.Ephemeral });
    }
  },
};
