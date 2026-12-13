const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function atMidnight(date) {
  const x = new Date(date);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(date, days) {
  const x = new Date(date);
  x.setDate(x.getDate() + days);
  return x;
}

function startOfWeek(date) {
  const x = atMidnight(date);
  const day = x.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(x, diff);
}

function quarterIndex(month) {
  return Math.floor(month / 3);
}

function shortDate(date) {
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function periodMeta(periodId, now = new Date()) {
  const today = atMidnight(now);
  const month = today.getMonth();
  const year = today.getFullYear();
  const q = quarterIndex(month);

  if (periodId === "today") {
    const hour = now.getHours();
    const end = Math.max(8, hour);
    let cursor = Math.max(0, end - 14);
    if (cursor % 2) cursor += 1;
    const buckets = [];
    for (let h = cursor; h <= end; h += 2) {
      buckets.push({ label: `${String(h).padStart(2, "0")}:00` });
    }
    const lastHour = buckets.length ? Number(buckets[buckets.length - 1].label.slice(0, 2)) : -1;
    if (hour > lastHour) buckets.push({ label: `${String(hour).padStart(2, "0")}:00` });
    if (buckets.length < 4) {
      buckets.length = 0;
      for (let h = 8; h <= 20; h += 2) buckets.push({ label: `${String(h).padStart(2, "0")}:00` });
    }
    return {
      id: "today",
      label: "Today",
      noun: "day",
      asOf: formatAsOf(now),
      buckets,
    };
  }

  if (periodId === "week") {
    const start = startOfWeek(today);
    const buckets = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i);
      buckets.push({ label: `${WEEKDAYS[d.getDay()]} ${d.getDate()}` });
    }
    return { id: "week", label: "This week", noun: "week", asOf: formatAsOf(now), buckets };
  }

  if (periodId === "month") {
    const start = new Date(year, month, 1);
    const days = today.getDate();
    const buckets = [];
    const step = days > 16 ? 2 : 1;
    for (let day = 1; day <= days; day += step) {
      buckets.push({ label: shortDate(new Date(year, month, day)) });
    }
    if (buckets[buckets.length - 1].label !== shortDate(today)) buckets.push({ label: shortDate(today) });
    return {
      id: "month",
      label: `${MONTHS[month]}, month to date`,
      noun: "month",
      asOf: formatAsOf(now),
      buckets,
    };
  }

  if (periodId === "quarter") {
    const qStart = new Date(year, q * 3, 1);
    const buckets = [];
    let cursor = startOfWeek(qStart);
    if (cursor < qStart) cursor = addDays(cursor, 7);
    while (cursor <= today) {
      buckets.push({ label: shortDate(cursor) });
      cursor = addDays(cursor, 7);
    }
    if (!buckets.length) buckets.push({ label: shortDate(today) });
    return {
      id: "quarter",
      label: `Q${q + 1} ${year}, to date`,
      noun: "quarter",
      asOf: formatAsOf(now),
      buckets,
    };
  }

  if (periodId === "year") {
    const buckets = [];
    for (let m = 0; m <= month; m++) buckets.push({ label: MONTHS_SHORT[m] });
    return {
      id: "year",
      label: `${year}, year to date`,
      noun: "year",
      asOf: formatAsOf(now),
      buckets,
    };
  }

  const buckets = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(year, month - i, 1);
    buckets.push({ label: MONTHS_SHORT[d.getMonth()] });
  }
  return {
    id: "trailing",
    label: "Trailing 12 months",
    noun: "year",
    asOf: formatAsOf(now),
    buckets,
  };
}

export function formatAsOf(now = new Date()) {
  return `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

export function daysAgoLabel(days, now = new Date()) {
  return shortDate(addDays(atMidnight(now), -days));
}
