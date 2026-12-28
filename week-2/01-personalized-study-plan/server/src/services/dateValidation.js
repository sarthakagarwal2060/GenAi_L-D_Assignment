const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function toUtcDayStart(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

export function calculateInclusiveUtcDays(deadline, now = new Date()) {
  const todayUtc = toUtcDayStart(now);
  const deadlineUtc = toUtcDayStart(deadline);

  if (!todayUtc || !deadlineUtc) {
    return { error: "Invalid goal deadline date" };
  }

  const days = Math.round((deadlineUtc.getTime() - todayUtc.getTime()) / MS_PER_DAY) + 1;

  if (days <= 0) {
    return { error: "Study goal deadline has already passed" };
  }

  if (days > 30) {
    return { error: "AI study plans support up to 30 inclusive days" };
  }

  return { days };
}

export function calculateTotalHours(days, hoursPerDay) {
  return Math.round(days * hoursPerDay * 100) / 100;
}
