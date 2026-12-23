const fs = require('node:fs');
const path = require('node:path');
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const config = require('./config');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // welcome DM + auto-role + audit ra/vào
    GatewayIntentBits.GuildModeration, // ban
    GatewayIntentBits.GuildMessages, // nhận sự kiện messageDelete/Update/BulkDelete
    GatewayIntentBits.MessageContent, // đọc nội dung tin nhắn cho audit (cần bật trong Developer Portal)
  ],
  partials: [Partials.Channel, Partials.Message], // Message: hỗ trợ audit tin nhắn bị xóa (uncached)
});

client.commands = new Collection();

// Load commands
const commandsPath = path.join(__dirname, 'commands');
if (fs.existsSync(commandsPath)) {
  const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));
  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
      client.commands.set(command.data.name, command);
    } else {
      console.warn(`[WARN] Command tại ${filePath} thiếu "data" hoặc "execute".`);
    }
  }
}

// Load events
const eventsPath = path.join(__dirname, 'events');
if (fs.existsSync(eventsPath)) {
  const eventFiles = fs.readdirSync(eventsPath).filter((file) => file.endsWith('.js'));
  for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args, client));
    } else {
      client.on(event.name, (...args) => event.execute(...args, client));
    }
  }
}

process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});

(async () => {
  try {
    await client.login(config.token());
  } catch (error) {
    console.error('Không thể khởi động bot:', error.message);
    process.exit(1);
  }
})();
