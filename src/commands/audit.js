const fs = require('node:fs');
const path = require('node:path');
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags, EmbedBuilder } = require('discord.js');
const { isPrivileged, botHasAdmin } = require('../utils/permissions');

const AUDIT_DIR = path.join(__dirname, '..', '..', 'data', 'audit');

const EVENT_LABELS = {
  'message.deleted': 'Tin nhắn bị xóa',
  'message.bulk_deleted': 'Tin nhắn bị xóa hàng loạt',
  'message.edited': 'Tin nhắn bị sửa',
  'user.renamed': 'Người dùng đổi tên',
  'member.joined': 'Vào server',
  'member.removed': 'Ra khỏi server',
  'role.updated': 'Role bị thay đổi',
  'member.roles_changed': 'Role của member thay đổi',
  'moderation.ban': 'Ban (bởi bot)',
  'moderation.tempban': 'Tempban (bởi bot)',
  'moderation.unban': 'Unban (bởi bot)',
  'moderation.tempban_expired': 'Hết hạn tempban (tự unban)',
  'channel.locked': 'Khoá kênh (bởi bot)',
  'channel.unlocked': 'Mở khoá kênh (bởi bot)',
  'channel.permissions_updated': 'Thay đổi permission kênh (bởi bot)',
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('audit')
    .setDescription('Xem audit log gần nhất trong server này (chỉ admin)')
    .addStringOption((opt) =>
      opt
        .setName('event')
        .setDescription('Lọc theo loại sự kiện')
        .setRequired(false)
        .addChoices(
          ...Object.entries(EVENT_LABELS).map(([value, name]) => ({ name, value }))
        )
    )
    .addIntegerOption((opt) =>
      opt
        .setName('limit')
        .setDescription('Số dòng gần nhất (1-50, mặc định 15)')
        .setMinValue(1)
        .setMaxValue(50)
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    if (!isPrivileged(interaction.member)) {
      return interaction.editReply({
        content: 'Bạn không có quyền dùng lệnh này (cần role admin được cấu hình hoặc quyền Administrator).',
      });
    }

    if (!botHasAdmin(interaction.guild)) {
      return interaction.editReply({
        content: 'Bot cần quyền **Administrator** trên server này. Hãy cấp quyền Administrator cho bot trước.',
      });
    }

    const eventFilter = interaction.options.getString('event');
    const limit = interaction.options.getInteger('limit') ?? 15;

    if (!fs.existsSync(AUDIT_DIR)) {
      return interaction.editReply({
        content: 'Chưa có audit log nào (thư mục `data/audit/` chưa tồn tại).',
      });
    }

    // Duyệt các file ngày gần nhất (tối đa 7 ngày), gom đủ limit dòng khớp filter
    const files = fs
      .readdirSync(AUDIT_DIR)
      .filter((f) => f.endsWith('.jsonl'))
      .sort()
      .reverse();

    if (files.length === 0) {
      return interaction.editReply({
        content: `Chưa có audit log nào cho server này (server: ${interaction.guild.name}).`,
      });
    }

    const matches = [];
    for (const file of files.slice(0, 7)) {
      const raw = fs.readFileSync(path.join(AUDIT_DIR, file), 'utf8');
      const lines = raw
        .trim()
        .split('\n')
        .filter(Boolean)
        .map((l) => {
          try {
            return JSON.parse(l);
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      for (const line of lines) {
        if (line.guildId !== interaction.guild.id) continue;
        if (eventFilter && line.event !== eventFilter) continue;
        matches.push(line);
      }
      if (matches.length >= 500) break;
    }

    const recent = matches.slice(-limit).reverse();
    if (recent.length === 0) {
      return interaction.editReply({
        content: `Không tìm thấy sự kiện ${eventFilter ? `"${EVENT_LABELS[eventFilter] ?? eventFilter}"` : 'nào'} trong 7 ngày gần nhất.`,
      });
    }

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setTitle(`📋 Audit log — ${interaction.guild.name} (${recent.length} sự kiện gần nhất)`)
      .setTimestamp()
      .setFooter({ text: `Xem: file data/audit/audit-YYYY-MM-DD.jsonl trên VPS` });

    for (const m of recent) {
      const label = EVENT_LABELS[m.event] ?? m.event;
      const time = `<t:${Math.floor(new Date(m.ts).getTime() / 1000)}:R>`;
      const channelLabel = formatChannel(interaction.guild, m);

      let desc;
      switch (m.event) {
        case 'message.deleted':
          desc = `${m.username ?? m.userId} [kênh ${channelLabel}]` +
            (m.content ? `\n> ${(m.content ?? '').slice(0, 200)}` : '');
          break;
        case 'message.edited':
          desc = `${m.username ?? m.userId} [kênh ${channelLabel}]` +
            (m.oldContent ? `\nTrước: ${(m.oldContent ?? '').slice(0, 150)}` : '') +
            (m.newContent ? `\nSau: ${(m.newContent ?? '').slice(0, 150)}` : '');
          break;
        case 'message.bulk_deleted':
          desc = `Xóa ${m.count} tin nhắn [kênh ${channelLabel}]`;
          break;
        case 'user.renamed':
          desc = `${m.userId}: ${m.username?.from ?? '?'} → ${m.username?.to ?? '?'}`;
          break;
        case 'member.joined':
        case 'member.removed':
          desc = `${m.username ?? m.userId}` + (m.accountAge != null ? ` (tài khoản ${m.accountAge} ngày tuổi)` : '');
          break;
        case 'role.updated':
          desc = `#${m.roleName}` + (m.name ? `\nTên: ${m.name.from} → ${m.name.to}` : '') +
            (m.position ? `\nVị trí: ${m.position.from} → ${m.position.to}` : '') +
            (m.permissions ? `\nQuyền: đã thay đổi` : '');
          break;
        case 'member.roles_changed':
          desc = `${m.username ?? m.userId}: +${(m.addedRoles ?? []).join(', ') || '—'} / -${(m.removedRoles ?? []).join(', ') || '—'}`;
          break;
        default:
          desc = `${m.username ?? m.userId ?? ''}` +
            (m.executorTag ? ` — bởi **${m.executorTag}**` : '') +
            (m.reason ? ` (lý do: ${m.reason})` : '');
      }

      embed.addFields({
        name: `${time} · ${label}`,
        value: (desc || '(không có chi tiết)').slice(0, 1000),
      });
    }

    return interaction.editReply({ embeds: [embed] });
  },
};

/**
 * Ưu tiên tên kênh đã lưu lúc ghi log; nếu log cũ chỉ có ID thì tra trong guild,
 * rồi fallback về mention <#id> (Discord sẽ tự hiện "#ten-kenh" nếu kênh còn tồn tại).
 */
function formatChannel(guild, entry) {
  if (entry.channelName) return `#${entry.channelName}`;
  if (!entry.channelId) return 'không rõ';

  const cached = guild.channels.cache.get(entry.channelId);
  if (cached) return `#${cached.name}`;

  return `<#${entry.channelId}>`;
}
