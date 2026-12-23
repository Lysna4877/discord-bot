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

module.exports = { isPrivileged };
