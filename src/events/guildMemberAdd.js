const { Events, EmbedBuilder } = require('discord.js');
const config = require('../config');
const { log: auditLog } = require('../utils/audit');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member, client) {
    // 0) Audit: thành viên vào server
    if (!member.user?.bot) {
      auditLog(member.guild, 'member.joined', {
        userId: member.id,
        username: member.user.username,
        accountAge: Math.floor(
          (Date.now() - member.user.createdTimestamp) / 86_400_000
        ),
      });
    }

    // 1) Gửi DM chào mừng
    await sendWelcomeDm(member);

    // 2) Auto-role
    await assignAutoRole(member);
  },
};

async function sendWelcomeDm(member) {
  const embed = new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle(`Chào mừng đến với ${member.guild.name}!`)
    .setDescription(
      [
        `Xin chào **${member.user.username}** 👋`,
        '',
        `Bạn vừa gia nhập **${member.guild.name}**.`,
        'Hãy đọc quy định của server và chúc bạn có thời gian vui vẻ!',
      ].join('\n')
    )
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .setTimestamp();

  try {
    await member.send({ embeds: [embed] });
    console.log(`[WELCOME] Đã gửi DM chào mừng tới ${member.user.tag}.`);
  } catch (error) {
    // Người dùng có thể tắt DM từ server lạ - không coi là lỗi nghiêm trọng
    console.warn(`[WELCOME] Không thể DM ${member.user.tag}: ${error.message}`);
  }
}

async function assignAutoRole(member) {
  const roleId = config.autoRoleId();
  if (!roleId) return; // chưa cấu hình auto-role

  const role = member.guild.roles.cache.get(roleId);
  if (!role) {
    console.warn(`[AUTOROLE] Không tìm thấy role ID ${roleId} trong server ${member.guild.name}.`);
    return;
  }

  // Kiểm tra bot có đủ quyền/role cao hơn role cần gán
  const me = member.guild.members.me;
  if (!me) return;

  if (!me.permissions.has('ManageRoles')) {
    console.warn('[AUTOROLE] Bot thiếu quyền Manage Roles.');
    return;
  }
  if (role.position >= me.roles.highest.position) {
    console.warn(
      `[AUTOROLE] Không thể gán role "${role.name}" vì nó cao hơn hoặc bằng role cao nhất của bot.`
    );
    return;
  }

  try {
    await member.roles.add(role, 'Auto-role khi gia nhập server');
    console.log(`[AUTOROLE] Đã gán role "${role.name}" cho ${member.user.tag}.`);
  } catch (error) {
    console.error(`[AUTOROLE] Lỗi gán role cho ${member.user.tag}:`, error.message);
  }
}
