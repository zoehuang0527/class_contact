const taipeiDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Taipei',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const weekdays = ['日', '一', '二', '三', '四', '五', '六'];

export function todayInTaipei() {
  return taipeiDate.format(new Date());
}

export function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

function asDate(key) {
  return new Date(key + 'T00:00:00Z');
}

export function shiftDay(key, amount) {
  const date = asDate(key);
  date.setUTCDate(date.getUTCDate() + amount);
  return dateKey(date);
}

export function shiftMonth(key, amount) {
  const date = asDate(key);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return dateKey(date);
}

export function monthDays(month) {
  const start = month.slice(0, 7) + '-01';
  const offset = asDate(start).getUTCDay();
  const end = shiftMonth(start, 1);
  const length = asDate(shiftDay(end, -1)).getUTCDate();
  const first = shiftDay(start, -offset);
  const cells = Math.max(35, Math.ceil((offset + length) / 7) * 7);
  return Array.from({ length: cells }, (_, index) => shiftDay(first, index));
}

export function dateLabel(key) {
  const [year, month, day] = key.split('-').map(Number);
  return { year, month, day, weekday: '星期' + weekdays[asDate(key).getUTCDay()] };
}

export function fullDate(key) {
  const { year, month, day, weekday } = dateLabel(key);
  return `${year} 年 ${month} 月 ${day} 日，${weekday}`;
}

export function shortDate(key, reference) {
  const { year, month, day } = dateLabel(key);
  return key.slice(0, 4) === reference.slice(0, 4)
    ? `${month} 月 ${day} 日`
    : `${year} 年 ${month} 月 ${day} 日`;
}
