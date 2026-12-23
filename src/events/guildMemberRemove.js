const { Events } = require('discord.js');
const { log } = require('../utils/audit');

module.exports = {
  name: Events.GuildMemberRemove,
  async execute(member) {
    if (member.user?.bot) return;

    log(member.guild, 'member.removed', {
      userId: member.id,
      username: member.user?.username ?? null,
      joinedAt: member.joinedTimestamp,
      accountAge: Math.floor((Date.now() - (member.user?.createdTimestamp ?? Date.now())) / 86_400_000),
      roles: member.roles.cache.map((r) => r.name),
    });
  },
};
