const fs = require('node:fs');
const path = require('node:path');
const { REST, Routes } = require('discord.js');
const config = require('./config');

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter((file) => file.endsWith('.js'));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if ('data' in command && 'execute' in command) {
    commands.push(command.data.toJSON());
  }
}

const rest = new REST().setToken(config.token());

(async () => {
  try {
    console.log(`Đang đăng ký ${commands.length} slash command...`);

    // GUILD_ID trong .env có thể chứa nhiều ID phân tách bằng dấu phẩy: "id1,id2"
    const guildIds = config
      .guildId()
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (guildIds.length === 0) {
      const data = await rest.put(Routes.applicationCommands(config.clientId()), { body: commands });
      console.log(`Đã đăng ký ${data.length} command global (có thể mất tối đa ~1 giờ để hiện).`);
      return;
    }

    for (const guildId of guildIds) {
      const data = await rest.put(Routes.applicationGuildCommands(config.clientId(), guildId), {
        body: commands,
      });
      console.log(`Đã đăng ký ${data.length} command cho guild ${guildId}.`);
    }
  } catch (error) {
    console.error('Lỗi đăng ký command:', error);
    process.exit(1);
  }
})();
