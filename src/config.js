require('dotenv').config();

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name, fallback = '') {
  return process.env[name] ?? fallback;
}

module.exports = {
  token: () => required('DISCORD_TOKEN'),
  clientId: () => required('CLIENT_ID'),
  guildId: () => optional('GUILD_ID', ''),
  autoRoleId: () => optional('AUTO_ROLE_ID', ''),
  adminRoleId: () => optional('ADMIN_ROLE_ID', ''),
};
