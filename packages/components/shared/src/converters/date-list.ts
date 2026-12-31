import { dateConverter } from './date.js';

export const dateListConverter = {
  fromAttribute: (value: string | null): Date[] | undefined => {
    return value
      ?.split(',')
      .map(dateConverter.fromAttribute)
      .filter(date => date !== undefined);
  },
  toAttribute: (values: Array<Date | undefined>): string => {
    const dates = values.filter(value => value instanceof Date).map(date => date.toISOString());
    return dates.join(',');
  }
};
