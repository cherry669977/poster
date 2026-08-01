export type PosterCalendarRow = {
  days: number[];
  columns: 6 | 7;
};

export function buildPosterRowsForDays(daysInMonth: number): PosterCalendarRow[] {
  if (!Number.isInteger(daysInMonth) || daysInMonth < 28 || daysInMonth > 31) {
    throw new Error("月份天数必须介于 28 到 31 天之间");
  }

  const days = Array.from({ length: daysInMonth }, (_, index) => index + 1);
  const rows = [
    days.slice(0, 6),
    days.slice(6, 12),
    days.slice(12, 18),
    days.slice(18, 24),
    days.slice(24),
  ];

  return rows.map((row, rowIndex) => ({
    days: row,
    columns: rowIndex === 4 && daysInMonth === 31 ? 7 : 6,
  }));
}
