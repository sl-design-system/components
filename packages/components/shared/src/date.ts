export function isSameDate(day1?: Date, day2?: Date): boolean {
  return (
    day1 instanceof Date &&
    day2 instanceof Date &&
    day1.getDate() === day2.getDate() &&
    day1.getMonth() === day2.getMonth() &&
    day1.getFullYear() === day2.getFullYear()
  );
}

export function isDateInList(date: Date, list?: Date[] | string): boolean {
  if (!list) {
    return false;
  }

  if (typeof list === 'string') {
    list = list.split(',').map(item => new Date(item));
  }

  return list.some(item => isSameDate(item, date));
}

export function normalizeDateTime(date: Date): Date {
  const normalized = new Date(date);
  normalized.setHours(0, 0, 0, 0);

  return normalized;
}

/**
 * Parses an ISO 8601 date (`YYYY-MM-DD`) or date-time (`YYYY-MM-DDTHH:mm[:ss[.sss]][Z|±HH:mm]`)
 * string. Unlike `new Date()`, a date-only string is parsed as a local date, so its calendar day is
 * preserved in every time zone. Returns `undefined` for anything else, including invalid dates such
 * as `2024-02-30`.
 */
export function parseISODate(value: string): Date | undefined {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (dateOnly) {
    const [year, month, day] = dateOnly.slice(1).map(Number),
      // An explicit local time avoids the numeric constructor's 1900 offset for years 0–99.
      date = new Date(`${value}T00:00:00`);

    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
      ? date
      : undefined;
  }

  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/.test(value)) {
    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? undefined : date;
  }

  return undefined;
}
