const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { isPrivileged, botHasAdmin } = require('../utils/permissions');
const { log: auditLog } = require('../utils/audit');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban vĩnh viễn một người dùng khỏi server (chỉ admin)')
    .addUserOption((opt) =>
      opt.setName('user').setDescription('Người cần ban').setRequired(true)
    )
    .addStringOption((opt) =>
      opt.setName('reason').setDescription('Lý do ban').setRequired(false)
    )
    .addIntegerOption((opt) =>
      opt
        .setName('delete_days')
        .setDescription('Xoá tin nhắn trong bao nhiêu ngày gần đây (0-7)')
        .setMinValue(0)
        .setMaxValue(7)
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    if (!isPrivileged(interaction.member)) {
      return interaction.reply({
        content: 'Bạn không có quyền dùng lệnh này (cần role admin được cấu hình hoặc quyền Administrator).',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (!botHasAdmin(interaction.guild)) {
      return interaction.reply({
        content: 'Bot cần quyền **Administrator** trên server này để thực hiện lệnh ban. Hãy cấp quyền Administrator cho bot trước.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const targetUser = interaction.options.getUser('user', true);
    const reason = interaction.options.getString('reason') || 'Không có lý do';
    const deleteDays = interaction.options.getInteger('delete_days') ?? 0;

    if (targetUser.id === interaction.user.id) {
      return interaction.reply({ content: 'Bạn không thể tự ban chính mình.', flags: MessageFlags.Ephemeral });
    }
    if (targetUser.id === interaction.client.user.id) {
      return interaction.reply({ content: 'Mình không thể tự ban chính mình.', flags: MessageFlags.Ephemeral });
    }

    // Kiểm tra vị trí role
    const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
    if (targetMember) {
      if (!targetMember.bannable) {
        return interaction.reply({
          content: 'Không thể ban người này (role của họ cao hơn bot hoặc bot thiếu quyền).',
          flags: MessageFlags.Ephemeral,
        });
      }
      const executor = interaction.member;
      if (executor.roles.highest.position <= targetMember.roles.highest.position && interaction.guild.ownerId !== executor.id) {
        return interaction.reply({
          content: 'Bạn không thể ban người có role cao hơn hoặc bằng bạn.',
          flags: MessageFlags.Ephemeral,
        });
      }
    }

    try {
      // Cố gắng DM trước khi ban
      await targetUser
        .send(`Bạn đã bị **ban vĩnh viễn** khỏi **${interaction.guild.name}**.\nLý do: ${reason}`)
        .catch(() => {});

      await interaction.guild.members.ban(targetUser.id, {
        deleteMessageSeconds: deleteDays * 24 * 60 * 60,
        reason: `${reason} | bởi ${interaction.user.tag}`,
      });

      // Audit: hành động moderation do bot thực hiện
      auditLog(interaction.guild, 'moderation.ban', {
        userId: targetUser.id,
        username: targetUser.username,
        reason,
        deleteDays,
        executorId: interaction.user.id,
        executorTag: interaction.user.tag,
      });

      return interaction.reply({
        content: `✅ Đã ban vĩnh viễn **${targetUser.tag}** (${targetUser.id}).\nLý do: ${reason}`,
      });
    } catch (error) {
      console.error('Lỗi ban:', error);
      return interaction.reply({ content: `Không thể ban người này: ${error.message}`, flags: MessageFlags.Ephemeral });
    }
  },
};
