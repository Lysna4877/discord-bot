const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags, ChannelType } = require('discord.js');
const { isPrivileged, botHasAdmin } = require('../utils/permissions');
const { log: auditLog } = require('../utils/audit');

const CHOICES = [
  { name: 'Cho phép (allow)', value: 'allow' },
  { name: 'Từ chối (deny)', value: 'deny' },
  { name: 'Kế thừa (reset về mặc định)', value: 'inherit' },
];

// option name -> Discord.js permission flag (string hoặc mảng flag)
const PERMISSION_MAP = {
  // Kênh text
  view: 'ViewChannel',
  send_messages: ['SendMessages', 'SendMessagesInThreads'],
  embeds: 'EmbedLinks',
  files: 'AttachFiles',
  reactions: 'AddReactions',
  threads: ['CreatePublicThreads', 'CreatePrivateThreads'],
  mentions: 'MentionEveryone',
  // Kênh voice
  connect: 'Connect',
  speak: 'Speak',
  moderate: ['MuteMembers', 'DeafenMembers', 'MoveMembers'],
  request_speak: 'RequestToSpeak',
  priority_speak: 'PrioritySpeaker',
  vad: 'UseVoiceActivity',
};

const OPTION_META = {
  view: 'Xem kênh (View Channel)',
  send_messages: 'Gửi tin nhắn (Send Messages)',
  embeds: 'Gửi embed (Embed Links)',
  files: 'Đính kèm tệp (Attach Files)',
  reactions: 'Thêm reaction (Add Reactions)',
  threads: 'Tạo thread (Create Public/Private Threads)',
  mentions: 'Nhắc @everyone/@here (Mention Everyone)',
  connect: 'Kết nối kênh voice (Connect)',
  speak: 'Nói trong kênh voice (Speak)',
  moderate: 'Đình chỉ/mất tiếng/chuyển member (Mute/Deafen/Move)',
  request_speak: 'Yêu cầu phát biểu (Request To Speak)',
  priority_speak: 'Ưu tiên phát biểu (Priority Speaker)',
  vad: 'Nhận dạng giọng nói (Voice Activity)',
};

const data = new SlashCommandBuilder()
  .setName('channel-perms')
  .setDescription('Cài đặt permission cho role/@everyone hoặc user trên kênh text & voice (chỉ admin)')
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('Kênh cần sửa (mặc định: kênh hiện tại)')
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildVoice)
      .setRequired(false)
  )
  .addRoleOption((opt) =>
    opt.setName('role').setDescription('Role cần sửa permission (mặc định: @everyone)').setRequired(false)
  )
  .addUserOption((opt) => opt.setName('member').setDescription('User cần sửa permission riêng (tuỳ chọn)').setRequired(false));

for (const name of Object.keys(PERMISSION_MAP)) {
  data.addStringOption((opt) =>
    opt.setName(name).setDescription(OPTION_META[name]).setRequired(false).addChoices(...CHOICES)
  );
}

data.setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels);

module.exports = {
  data,

  async execute(interaction) {
    if (!isPrivileged(interaction.member)) {
      return interaction.reply({
        content: 'Bạn không có quyền dùng lệnh này (cần role admin được cấu hình hoặc quyền Administrator).',
        flags: MessageFlags.Ephemeral,
      });
    }

    if (!botHasAdmin(interaction.guild)) {
      return interaction.reply({
        content: 'Bot cần quyền **Administrator** trên server này để cài đặt permission. Hãy cấp quyền Administrator cho bot trước.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const channel = interaction.options.getChannel('channel') || interaction.channel;
    if (!channel || !('permissionOverwrites' in channel)) {
      return interaction.reply({ content: 'Kênh không hợp lệ hoặc không hỗ trợ chỉnh permission.', flags: MessageFlags.Ephemeral });
    }

    // Target: user riêng > role (mặc định @everyone)
    const targetUser = interaction.options.getUser('member');
    const targetRole = interaction.options.getRole('role');
    let target;
    let targetName;
    if (targetUser) {
      target = targetUser;
      targetName = targetUser.tag;
    } else {
      target = targetRole || interaction.guild.roles.everyone;
      targetName = targetRole ? `#${targetRole.name}` : '@everyone';
    }

    // Kiểm tra bot có quyền Manage Channels trong kênh
    const me = interaction.guild.members.me;
    if (!channel.permissionsFor(me)?.has(PermissionFlagsBits.ManageChannels)) {
      return interaction.reply({
        content: 'Bot thiếu quyền **Manage Channels** trong kênh này.',
        flags: MessageFlags.Ephemeral,
      });
    }

    // Role cao hơn/bằng role cao nhất của bot thì không sửa được (mỗi trường hợp target là role)
    if (targetRole && targetRole.position >= me.roles.highest.position) {
      return interaction.reply({
        content: `Không thể sửa permission của role **${target.name}** vì role cao hơn hoặc bằng role cao nhất của bot.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    // Gom các permission được chọn
    const perms = {};
    const applied = [];
    for (const [optName, flags] of Object.entries(PERMISSION_MAP)) {
      const choice = interaction.options.getString(optName);
      if (!choice) continue;

      const value = choice === 'allow' ? true : choice === 'deny' ? false : null;
      const flagList = Array.isArray(flags) ? flags : [flags];
      for (const flag of flagList) perms[flag] = value;
      applied.push(`${OPTION_META[optName]}: ${choice === 'allow' ? '✅ allow' : choice === 'deny' ? '⛔ deny' : '♻️ kế thừa'}`);
    }

    if (applied.length === 0) {
      return interaction.reply({
        content: 'Bạn cần chọn ít nhất một quyền (ví dụ: `send_messages`, `connect`...). Tất cả quyền tuỳ chọn là: ' +
          Object.keys(PERMISSION_MAP).join(', '),
        flags: MessageFlags.Ephemeral,
      });
    }

    try {
      await channel.permissionOverwrites.edit(target, perms, {
        reason: `Cài đặt permission bởi ${interaction.user.tag}`,
      });

      // Audit: thay đổi quyền kênh do bot thực hiện
      auditLog(interaction.guild, 'channel.permissions_updated', {
        channelId: channel.id,
        channelName: channel.name,
        channelType: channel.type === ChannelType.GuildVoice ? 'voice' : 'text',
        targetName,
        targetId: target.id,
        targetIsUser: Boolean(targetUser),
        applied,
        executorId: interaction.user.id,
        executorTag: interaction.user.tag,
      });

      const channelLabel = channel.type === ChannelType.GuildVoice ? `kênh voice **${channel.name}**` : `kênh **${channel.name}**`;
      return interaction.reply({
        content:
          `✅ Đã cập nhật permission cho **${targetName}** trên ${channelLabel}:\n` +
          applied.join('\n'),
      });
    } catch (error) {
      console.error('Lỗi channel-perms:', error);
      return interaction.reply({ content: `Không thể cập nhật permission: ${error.message}`, flags: MessageFlags.Ephemeral });
    }
  },
};
