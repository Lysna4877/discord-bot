const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const FILE = path.join(DATA_DIR, 'tempbans.json');

function ensureFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, '[]', 'utf8');
}

function loadAll() {
  ensureFile();
  try {
    const raw = fs.readFileSync(FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveAll(items) {
  ensureFile();
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(items, null, 2), 'utf8');
  fs.renameSync(tmp, FILE);
}

function add(entry) {
  const items = loadAll().filter(
    (e) => !(e.guildId === entry.guildId && e.userId === entry.userId)
  );
  items.push(entry);
  saveAll(items);
}

function remove(guildId, userId) {
  const items = loadAll().filter((e) => !(e.guildId === guildId && e.userId === userId));
  saveAll(items);
}

function getPending() {
  return loadAll();
}

module.exports = { add, remove, getPending, loadAll };
