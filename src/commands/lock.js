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
    .setName('lock')
    .setDescription('Khoá một kênh voice hoặc text (chỉ admin)')
    .addChannelOption((opt) =>
      opt
        .setName('channel')
        .setDescription('Kênh cần khoá (mặc định: kênh hiện tại)')
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildVoice)
        .setRequired(false)
    )
    .addStringOption((opt) => opt.setName('reason').setDescription('Lý do khoá').setRequired(false))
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
        content: 'Bot cần quyền **Administrator** trên server này để thực hiện lệnh lock. Hãy cấp quyền Administrator cho bot trước.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const channel = interaction.options.getChannel('channel') || interaction.channel;
    const reason = interaction.options.getString('reason') || `Khoá bởi ${interaction.user.tag}`;

    if (!channel || !('permissionOverwrites' in channel)) {
      return interaction.reply({ content: 'Kênh không hợp lệ hoặc không hỗ trợ khoá.', flags: MessageFlags.Ephemeral });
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
        // Khoá voice: chặn @everyone kết nối
        await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
          Connect: false,
        }, { reason });

        auditLog(interaction.guild, 'channel.locked', {
          channelId: channel.id,
          channelName: channel.name,
          channelType: 'voice',
          reason,
          executorId: interaction.user.id,
          executorTag: interaction.user.tag,
        });

        return interaction.reply({ content: `🔒 Đã khoá kênh voice **${channel.name}**. Lý do: ${reason}` });
      }

      // Text channel (hoặc loại text-based khác)
      await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
        SendMessages: false,
        SendMessagesInThreads: false,
        CreatePublicThreads: false,
        CreatePrivateThreads: false,
        AddReactions: false,
      }, { reason });

      auditLog(interaction.guild, 'channel.locked', {
        channelId: channel.id,
        channelName: channel.name,
        channelType: 'text',
        reason,
        executorId: interaction.user.id,
        executorTag: interaction.user.tag,
      });

      return interaction.reply({ content: `🔒 Đã khoá kênh **${channel}**. Lý do: ${reason}` });
    } catch (error) {
      console.error('Lỗi lock:', error);
      return interaction.reply({ content: `Không thể khoá kênh: ${error.message}`, flags: MessageFlags.Ephemeral });
    }
  },
};
