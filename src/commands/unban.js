const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { isPrivileged, botHasAdmin } = require('../utils/permissions');
const { remove: removeTempban } = require('../utils/tempban-store');
const { log: auditLog } = require('../utils/audit');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Gỡ ban một người dùng đã bị ban trước đó (chỉ admin)')
    .addStringOption((opt) =>
      opt
        .setName('user')
        .setDescription('Người cần gỡ ban (tên hiển thị hoặc ID)')
        .setAutocomplete(true)
        .setRequired(true)
    )
    .addStringOption((opt) => opt.setName('reason').setDescription('Lý do gỡ ban').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  // Gợi ý từ danh sách ban của guild (tối đa 25 mục)
  async autocomplete(interaction) {
    const query = (interaction.options.getFocused() ?? '').trim().toLowerCase();
    const choices = [];
    const bans = await interaction.guild.bans.fetch().catch(() => new Map());

    for (const ban of bans.values()) {
      const user = ban.user;
      if (!user) continue; // người dùng đã bị xoá khỏi Discord - không thể gợi ý
      const label = `${user.tag} (${user.id})`;
      if (!query || label.toLowerCase().includes(query) || user.id.includes(query)) {
        choices.push({ name: label, value: user.id });
        if (choices.length >= 25) break;
      }
    }

    if (choices.length === 0) {
      choices.push({ name: 'Không tìm thấy người dùng trong danh sách ban', value: 'none' });
    }
    await interaction.respond(choices);
  },

  async execute(interaction) {
    if (!isPrivileged(interaction.member)) {
      return interaction.reply({
        content: 'Bạn không có quyền dùng lệnh này (cần role admin được cấu hình hoặc quyền Administrator).',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (!botHasAdmin(interaction.guild)) {
      return interaction.reply({
        content: 'Bot cần quyền **Administrator** trên server này để thực hiện lệnh unban. Hãy cấp quyền Administrator cho bot trước.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const targetId = interaction.options.getString('user', true);
    if (targetId === 'none') {
      return interaction.reply({
        content: 'Không tìm thấy người dùng này trong danh sách ban.',
        flags: MessageFlags.Ephemeral,
      });
    }
    const reason = interaction.options.getString('reason') || 'Không có lý do';

    const bans = await interaction.guild.bans.fetch().catch(() => new Map());
    const ban = bans.get(targetId);
    if (!ban) {
      return interaction.reply({
        content: 'Không tìm thấy người này trong danh sách ban (có thể đã được gỡ ban hoặc ID không đúng).',
        flags: MessageFlags.Ephemeral,
      });
    }

    const label = ban.user?.tag ?? targetId;
    try {
      await interaction.guild.members.unban(targetId, {
        reason: `${reason} | bởi ${interaction.user.tag}`,
      });

      // Dọn lịch tempban (nếu có) để timer không chạy lại
      removeTempban(interaction.guild.id, targetId);

      // Audit: hành động moderation do bot thực hiện
      auditLog(interaction.guild, 'moderation.unban', {
        userId: targetId,
        username: ban.user?.username ?? null,
        reason,
        executorId: interaction.user.id,
        executorTag: interaction.user.tag,
      });

      return interaction.reply({
        content: `✅ Đã gỡ ban **${label}** (${targetId}).\nLý do: ${reason}`,
      });
    } catch (error) {
      if (error.code === 10026) {
        // Unknown Ban: vốn không bị ban
        removeTempban(interaction.guild.id, targetId);
        return interaction.reply({
          content: `Người này (${label}) vốn đã không bị ban.`,
          flags: MessageFlags.Ephemeral,
        });
      }
      console.error('Lỗi unban:', error);
      return interaction.reply({ content: `Không thể gỡ ban: ${error.message}`, flags: MessageFlags.Ephemeral });
    }
  },
};
