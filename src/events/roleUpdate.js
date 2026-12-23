const { Events } = require('discord.js');
const { log } = require('../utils/audit');

module.exports = {
  name: Events.RoleUpdate,
  async execute(oldRole, newRole) {
    const changes = {};
    if (oldRole.name !== newRole.name) changes.name = { from: oldRole.name, to: newRole.name };
    if (oldRole.color !== newRole.color) changes.color = { from: oldRole.color, to: newRole.color };
    if (oldRole.position !== newRole.position) changes.position = { from: oldRole.position, to: newRole.position };
    if (oldRole.hoist !== newRole.hoist) changes.hoist = { from: oldRole.hoist, to: newRole.hoist };
    if (oldRole.mentionable !== newRole.mentionable) changes.mentionable = { from: oldRole.mentionable, to: newRole.mentionable };

    const oldPerms = oldRole.permissions.bitfield.toString();
    const newPerms = newRole.permissions.bitfield.toString();
    if (oldPerms !== newPerms) {
      changes.permissions = { from: oldPerms, to: newPerms };
    }

    if (Object.keys(changes).length === 0) return;

    log(newRole.guild, 'role.updated', {
      roleId: newRole.id,
      roleName: newRole.name,
      ...changes,
    });
  },
};
