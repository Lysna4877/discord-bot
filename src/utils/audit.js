const fs = require('node:fs');
const path = require('node:path');

const AUDIT_DIR = path.join(__dirname, '..', '..', 'data', 'audit');

function ensureDir() {
  if (!fs.existsSync(AUDIT_DIR)) fs.mkdirSync(AUDIT_DIR, { recursive: true });
}

/**
 * Ghi một sự kiện vào file audit theo ngày: data/audit/audit-YYYY-MM-DD.jsonl
 * Mỗi dòng là một object JSON (JSONL) - dễ grep, dễ đọc, không ghi đè file cũ.
 *
 * event: 'message.deleted' | 'message.bulk_deleted' | 'message.edited'
 *        | 'user.renamed' | 'user.avatar_changed' | 'member.joined'
 *        | 'member.removed' | 'role.updated' | 'member.roles_changed'
 *        | 'moderation.ban' | 'moderation.tempban' | 'moderation.unban'
 *        | 'channel.locked' | 'channel.unlocked' | 'channel.permissions_updated'
 */
function log(guild, event, details = {}) {
  try {
    ensureDir();
    const now = new Date();
    const file = path.join(AUDIT_DIR, `audit-${now.toISOString().slice(0, 10)}.jsonl`);

    const entry = {
      ts: now.toISOString(),
      guildId: guild.id,
      guildName: guild.name,
      event,
      ...details,
    };
    fs.appendFileSync(file, `${JSON.stringify(entry)}\n`, 'utf8');
  } catch (error) {
    // Audit log không được làm crash bot
    console.error('[AUDIT] Không thể ghi log:', error.message);
  }
}

module.exports = { log };
