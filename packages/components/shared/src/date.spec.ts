import { describe, expect, it } from 'vitest';
import { parseISODate } from './date.js';

describe('parseISODate', () => {
  it('should parse a date-only string as a local date', () => {
    const date = parseISODate('2024-11-29');

    expect(date?.getFullYear()).to.equal(2024);
    expect(date?.getMonth()).to.equal(10);
    expect(date?.getDate()).to.equal(29);
    expect(date?.getHours()).to.equal(0);
  });

  it('should preserve years below 100, including leap days', () => {
    expect(parseISODate('0000-02-29')?.getFullYear()).to.equal(0);
    expect(parseISODate('0099-12-31')?.getFullYear()).to.equal(99);
  });

  it('should parse a date-time string with an offset', () => {
    expect(parseISODate('2024-01-02T00:00:00+02:00')?.toISOString()).to.equal(
      '2024-01-01T22:00:00.000Z'
    );
  });

  it('should parse a date-time string in UTC', () => {
    expect(parseISODate('2024-01-01T23:00:00.000Z')?.toISOString()).to.equal(
      '2024-01-01T23:00:00.000Z'
    );
  });

  it('should return undefined for a date that does not exist', () => {
    expect(parseISODate('2024-02-30')).to.be.undefined;
  });

  it('should return undefined for strings that are not ISO dates', () => {
    expect(parseISODate('')).to.be.undefined;
    expect(parseISODate('Bob 2')).to.be.undefined;
    expect(parseISODate('29-11-2024')).to.be.undefined;
    expect(parseISODate('2024-11-29 12:00')).to.be.undefined;
  });
});
