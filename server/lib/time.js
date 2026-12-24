// Start of the current day in India, as an ISO string in UTC (the format of created_at).
export function startOfTodayIST(now) {
  const ymd = new Date(now.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return new Date(`${ymd}T00:00:00+05:30`).toISOString();
}
