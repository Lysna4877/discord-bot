const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { isPrivileged, botHasAdmin } = require('../utils/permissions');
const { parseDuration, formatDuration } = require('../utils/duration');
const { add: storeTempban } = require('../utils/tempban-store');
const { scheduleUnban } = require('../utils/tempban-scheduler');
const { log: auditLog } = require('../utils/audit');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tempban')
    .setDescription('Ban tạm thời một người dùng (tự gỡ ban khi hết hạn, chỉ admin)')
    .addUserOption((opt) => opt.setName('user').setDescription('Người cần ban').setRequired(true))
    .addStringOption((opt) =>
      opt
        .setName('duration')
        .setDescription('Thời gian ban, ví dụ: 30m, 2h, 1d, 1d2h30m (tối đa 7 ngày)')
        .setRequired(true)
    )
    .addStringOption((opt) => opt.setName('reason').setDescription('Lý do ban').setRequired(false))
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
        content: 'Bot cần quyền **Administrator** trên server này để thực hiện lệnh tempban. Hãy cấp quyền Administrator cho bot trước.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const targetUser = interaction.options.getUser('user', true);
    const durationInput = interaction.options.getString('duration', true);
    const reason = interaction.options.getString('reason') || 'Không có lý do';
    const deleteDays = interaction.options.getInteger('delete_days') ?? 0;

    const parsed = parseDuration(durationInput);
    if (!parsed) {
      return interaction.reply({
        content: 'Thời gian không hợp lệ. Ví dụ hợp lệ: `30m`, `2h`, `1d`, `1d2h30m` (đơn vị: s/m/h/d/w).',
        flags: MessageFlags.Ephemeral,
      });
    }
    if (parsed.overMax) {
      return interaction.reply({
        content: 'Thời gian ban tối đa là 7 ngày. Hãy dùng `/ban` nếu muốn ban vĩnh viễn.',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (targetUser.id === interaction.user.id) {
      return interaction.reply({ content: 'Bạn không thể tự ban chính mình.', flags: MessageFlags.Ephemeral });
    }
    if (targetUser.id === interaction.client.user.id) {
      return interaction.reply({ content: 'Mình không thể tự ban chính mình.', flags: MessageFlags.Ephemeral });
    }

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

    const durationMs = parsed.ms;
    const durationLabel = formatDuration(durationMs);
    const unbanAt = new Date(Date.now() + durationMs);

    try {
      await targetUser
        .send(
          `Bạn đã bị **ban tạm thời** khỏi **${interaction.guild.name}** trong **${durationLabel}**.\nLý do: ${reason}\nGỡ ban lúc: <t:${Math.floor(unbanAt.getTime() / 1000)}:F>`
        )
        .catch(() => {});

      await interaction.guild.members.ban(targetUser.id, {
        deleteMessageSeconds: deleteDays * 24 * 60 * 60,
        reason: `[TEMPBAN ${durationLabel}] ${reason} | bởi ${interaction.user.tag}`,
      });

      const entry = {
        guildId: interaction.guild.id,
        userId: targetUser.id,
        userTag: targetUser.tag,
        channelId: interaction.channelId,
        reason,
        durationLabel,
        unbanAt: unbanAt.getTime(),
        createdAt: Date.now(),
        moderatorId: interaction.user.id,
      };
      storeTempban(entry);
      scheduleUnban(interaction.client, entry);

      // Audit: hành động moderation do bot thực hiện
      auditLog(interaction.guild, 'moderation.tempban', {
        userId: targetUser.id,
        username: targetUser.username,
        reason,
        durationLabel,
        unbanAt: unbanAt.toISOString(),
        executorId: interaction.user.id,
        executorTag: interaction.user.tag,
      });

      await interaction.reply({
        content: `✅ Đã ban tạm thời **${targetUser.tag}** (${targetUser.id}) trong **${durationLabel}**.\nGỡ ban lúc: <t:${Math.floor(unbanAt.getTime() / 1000)}:F>\nLý do: ${reason}`,
      });
    } catch (error) {
      console.error('Lỗi tempban:', error);
      return interaction.reply({ content: `Không thể ban người này: ${error.message}`, flags: MessageFlags.Ephemeral });
    }
  },
};
