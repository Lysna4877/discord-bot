/**
 * Parse chuỗi thời gian dạng: 30s, 10m, 2h, 1d, 1w (có thể kết hợp: 1d2h30m)
 * Trả về số mili-giây. Trả về null nếu không hợp lệ.
 */
function parseDuration(input) {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim().toLowerCase();
  if (!str) return null;

  const regex = /(\d+)\s*(w|d|h|m|s)/g;
  let match;
  let total = 0;
  let matched = '';

  while ((match = regex.exec(str)) !== null) {
    matched += match[0];
    const value = Number(match[1]);
    const unit = match[2];
    const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
    total += value * multipliers[unit];
  }

  // Đảm bảo toàn bộ chuỗi đều là các cụm thời gian hợp lệ
  if (matched.replace(/\s+/g, '') !== str.replace(/\s+/g, '')) return null;
  if (total <= 0) return null;

  // Discord temp-ban tối đa 7 ngày
  const max = 7 * 24 * 60 * 60 * 1000;
  if (total > max) return { ms: total, overMax: true, maxMs: max };

  return { ms: total, overMax: false, maxMs: max };
}

function formatDuration(ms) {
  const parts = [];
  const units = [
    ['ngày', 86_400_000],
    ['giờ', 3_600_000],
    ['phút', 60_000],
    ['giây', 1000],
  ];
  let remaining = ms;
  for (const [label, size] of units) {
    const qty = Math.floor(remaining / size);
    if (qty > 0) {
      parts.push(`${qty} ${label}`);
      remaining -= qty * size;
    }
  }
  return parts.length ? parts.join(' ') : '0 giây';
}

module.exports = { parseDuration, formatDuration };
