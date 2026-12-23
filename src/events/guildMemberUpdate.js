const { Events } = require('discord.js');
const { log } = require('../utils/audit');

module.exports = {
  name: Events.GuildMemberUpdate,
  async execute(oldMember, newMember) {
    // Bỏ qua các thay đổi nhỏ (nickname, voice channel...) nếu chỉ có vậy
    const oldRoleIds = oldMember.roles.cache.map((r) => r.id).sort();
    const newRoleIds = newMember.roles.cache.map((r) => r.id).sort();
    if (oldRoleIds.join() === newRoleIds.join()) return; // không đổi role

    log(newMember.guild, 'member.roles_changed', {
      userId: newMember.id,
      username: newMember.user?.username ?? null,
      added: newRoleIds.filter((id) => !oldRoleIds.includes(id)),
      removed: oldRoleIds.filter((id) => !newRoleIds.includes(id)),
      // Ghi lại tên role tại thời điểm log (đễ truy vết hơn chỉ ID)
      addedRoles: newRoleIds
        .filter((id) => !oldRoleIds.includes(id))
        .map((id) => newMember.guild.roles.cache.get(id)?.name ?? id),
      removedRoles: oldRoleIds
        .filter((id) => !newRoleIds.includes(id))
        .map((id) => oldMember.guild.roles.cache.get(id)?.name ?? id),
    });
  },
};
