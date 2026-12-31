import { parseISODate } from '../date.js';

export const dateConverter = {
  fromAttribute: (value: string | null): Date | undefined => {
    if (!value) {
      return undefined;
    }

    const trimmed = value.trim();

    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return parseISODate(trimmed);
    }

    const date = Date.parse(value);

    return isNaN(date) ? undefined : new Date(date);
  },
  toAttribute: (value: Date | undefined): string => {
    return value ? value.toISOString() : '';
  }
};
