const { getPending, remove } = require('./tempban-store');
const { log: auditLog } = require('./audit');

const timers = new Map(); // key: `${guildId}:${userId}`

function key(guildId, userId) {
  return `${guildId}:${userId}`;
}

async function unbanNow(client, entry) {
  const k = key(entry.guildId, entry.userId);
  timers.delete(k);

  try {
    const guild = await client.guilds.cache.get(entry.guildId) ?? await client.guilds.fetch(entry.guildId);
    await guild.members.unban(entry.userId, `Hết hạn tempban (${entry.durationLabel || 'tempban'})`);
    console.log(`[TEMPBAN] Đã tự gỡ ban ${entry.userTag || entry.userId} trong guild ${entry.guildId}.`);

    // Audit: tự động gỡ ban khi hết hạn
    auditLog(guild, 'moderation.tempban_expired', {
      userId: entry.userId,
      username: entry.userTag ?? null,
      reason: entry.reason ?? null,
      durationLabel: entry.durationLabel ?? null,
      unbanAt: entry.unbanAt ? new Date(entry.unbanAt).toISOString() : null,
      executorId: entry.moderatorId ?? null,
    });

    // Thông báo vào kênh đã dùng lệnh (nếu còn)
    if (entry.channelId) {
      const channel = await client.channels.fetch(entry.channelId).catch(() => null);
      if (channel && channel.isTextBased()) {
        await channel
          .send(`⏰ Đã tự gỡ ban **${entry.userTag || entry.userId}** (hết hạn ${entry.durationLabel || 'tempban'}).`)
          .catch(() => {});
      }
    }
  } catch (err) {
    // Unknown Ban (10026) = đã được gỡ ban thủ công; coi như xong
    if (err && err.code === 10026) {
      console.log(`[TEMPBAN] ${entry.userTag || entry.userId} đã được gỡ ban trước đó.`);
    } else {
      console.error(`[TEMPBAN] Không thể tự gỡ ban ${entry.userTag || entry.userId}:`, err.message);
    }
  } finally {
    remove(entry.guildId, entry.userId);
  }
}

function scheduleUnban(client, entry) {
  const k = key(entry.guildId, entry.userId);
  // Xoá timer cũ nếu có
  const existing = timers.get(k);
  if (existing) clearTimeout(existing);

  const delay = Math.max(0, entry.unbanAt - Date.now());
  // setTimeout giới hạn ~24.8 ngày; tempban tối đa 7 ngày nên an toàn
  const timer = setTimeout(() => {
    unbanNow(client, entry).catch((err) => console.error('[TEMPBAN] Lỗi unban:', err));
  }, delay);

  // Cho phép process thoát tự nhiên nếu chỉ còn timer này
  if (typeof timer.unref === 'function') timer.unref();
  timers.set(k, timer);
}

function scheduleAllPending(client) {
  const pending = getPending();
  let scheduled = 0;
  let immediate = 0;

  for (const entry of pending) {
    if (!entry || !entry.guildId || !entry.userId || !entry.unbanAt) continue;
    if (entry.unbanAt <= Date.now()) {
      immediate++;
      unbanNow(client, entry).catch((err) => console.error('[TEMPBAN] Lỗi unban overdue:', err));
    } else {
      scheduled++;
      scheduleUnban(client, entry);
    }
  }

  if (pending.length > 0) {
    console.log(`[TEMPBAN] Đã nạp ${pending.length} tempban đang chờ (lên lịch: ${scheduled}, quá hạn: ${immediate}).`);
  }
}

module.exports = { scheduleUnban, scheduleAllPending };
