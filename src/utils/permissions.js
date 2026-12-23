const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');

/**
 * Kiểm tra người dùng có quyền quản trị bot hay không.
 * Cho phép nếu: có quyền Administrator của Discord HOẶC có role ADMIN_ROLE_ID
 * (hoặc role có quyền Administrator).
 */
function isPrivileged(member) {
  if (!member) return false;
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  const adminRoleId = config.adminRoleId();
  if (!adminRoleId) return false;

  const role = member.roles.cache.get(adminRoleId);
  if (member.roles.cache.has(adminRoleId)) return true;

  // Phòng trường hợp cache chưa đầy đủ: kiểm tra theo id
  return member.roles.cache.some(
    (r) => r.id === adminRoleId || r.permissions.has(PermissionFlagsBits.Administrator)
  );
}

/**
 * Kiểm tra chính BOT có quyền Administrator trong guild hay không.
 * (hoặc là chủ server). Bắt buộc cho các lệnh điều hành: ban/tempban/unban/lock/unlock/channel-perms.
 */
function botHasAdmin(guild) {
  const me = guild.members.me;
  if (!me) return false;
  if (guild.ownerId === me.id) return true;
  return me.permissions.has(PermissionFlagsBits.Administrator);
}

module.exports = { isPrivileged, botHasAdmin };
