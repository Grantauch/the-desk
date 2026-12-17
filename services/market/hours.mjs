// New York Stock Exchange hours, holidays and early closes.
// Regular session 9:30 AM to 4:00 PM Eastern. Crypto trades around the clock.

const ZONE = 'America/New_York';

// Full closures. Update each year from the NYSE holiday calendar.
const HOLIDAYS = new Set([
  '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
  '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
  '2028-01-17', '2028-02-21', '2028-04-14', '2028-05-29', '2028-06-19', '2028-07-04', '2028-09-04', '2028-11-23', '2028-12-25',
]);

// Days the market closes at 1:00 PM Eastern.
const EARLY_CLOSES = new Set(['2026-11-27', '2026-12-24', '2027-11-26', '2028-07-03', '2028-11-24']);

const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hourCycle: 'h23',
});

export function nyParts(date) {
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour) % 24;
  return {
    year: Number(parts.year), month: Number(parts.month), day: Number(parts.day),
    hour, minute: Number(parts.minute), weekday: parts.weekday,
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: hour * 60 + Number(parts.minute),
  };
}

export function nyDateKey(date) {
  return nyParts(date).dateKey;
}

// The instant when New York's wall clock reads y-m-d hh:mm.
export function nyTime(year, month, day, hour, minute) {
  let guess = Date.UTC(year, month - 1, day, hour, minute) + 5 * 3600_000;
  for (let i = 0; i < 3; i++) {
    const p = nyParts(new Date(guess));
    const shown = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    const wanted = Date.UTC(year, month - 1, day, hour, minute);
    if (shown === wanted) break;
    guess += wanted - shown;
  }
  return new Date(guess);
}

export function isTradingDay(dateKey, weekday) {
  if (weekday === 'Sat' || weekday === 'Sun') return false;
  return !HOLIDAYS.has(dateKey);
}

function sessionFor(year, month, day) {
  const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const early = EARLY_CLOSES.has(key);
  return {
    key,
    open: nyTime(year, month, day, 9, 30),
    close: nyTime(year, month, day, early ? 13 : 16, 0),
    early,
  };
}

function nextTradingSessionFrom(date) {
  const start = nyParts(date);
  let cursor = Date.UTC(start.year, start.month - 1, start.day, 12);
  for (let i = 0; i < 14; i++) {
    const d = new Date(cursor);
    const y = d.getUTCFullYear(); const m = d.getUTCMonth() + 1; const day = d.getUTCDate();
    const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()];
    const key = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (isTradingDay(key, weekday)) {
      const session = sessionFor(y, m, day);
      if (session.close > date) return session;
    }
    cursor += 86400_000;
  }
  return null;
}

// state: 'open' | 'closed'. reason explains a closed market in plain words.
export function marketStatus(now = new Date()) {
  const p = nyParts(now);
  const session = nextTradingSessionFrom(now);
  const todayIsSession = session && session.key === p.dateKey;
  if (todayIsSession && now >= session.open && now < session.close) {
    return { state: 'open', closesAt: session.close.toISOString(), early: session.early, reason: '' };
  }
  let reason = 'The market is closed for the night.';
  if (p.weekday === 'Sat' || p.weekday === 'Sun') reason = 'The market is closed for the weekend.';
  else if (HOLIDAYS.has(p.dateKey)) reason = 'The market is closed for a holiday.';
  else if (todayIsSession && now < session.open) reason = 'The market has not opened yet today.';
  let next = session;
  if (todayIsSession && now >= session.close) next = nextTradingSessionFrom(new Date(session.close.getTime() + 60_000));
  if (next && next.key === p.dateKey && now >= next.open) next = nextTradingSessionFrom(new Date(next.close.getTime() + 60_000));
  return { state: 'closed', opensAt: next ? next.open.toISOString() : null, reason };
}

export function isOpen(now = new Date()) {
  return marketStatus(now).state === 'open';
}

// True once the regular session for this New York date has finished.
export function afterCloseOf(dateKey, now = new Date()) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return now >= sessionFor(y, m, d).close;
}
