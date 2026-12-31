import { describe, expect, it } from 'vitest';
import { dateConverter, dateListConverter } from './converters.js';

describe('dateConverter', () => {
  it('should read a date-only attribute as a local calendar date', () => {
    expect(dateConverter.fromAttribute('2026-03-14')).to.deep.equal(new Date(2026, 2, 14));
  });

  it('should preserve the instant of a date-time with an offset', () => {
    expect(dateConverter.fromAttribute('2024-01-02T00:00:00+02:00')?.toISOString()).to.equal(
      '2024-01-01T22:00:00.000Z'
    );
  });

  it('should ignore missing and invalid dates', () => {
    expect(dateConverter.fromAttribute(null)).to.be.undefined;
    expect(dateConverter.fromAttribute('')).to.be.undefined;
    expect(dateConverter.fromAttribute('2024-02-30')).to.be.undefined;
  });
});

describe('dateListConverter', () => {
  it('should read local dates and date-times in order, skipping invalid entries', () => {
    expect(
      dateListConverter.fromAttribute(
        '2024-02-29, 2024-02-30, invalid, 2024-03-01,2024-03-02T10:00Z'
      )
    ).to.deep.equal([new Date(2024, 1, 29), new Date(2024, 2, 1), new Date('2024-03-02T10:00Z')]);
  });

  it('should distinguish a missing attribute from an empty list', () => {
    expect(dateListConverter.fromAttribute(null)).to.be.undefined;
    expect(dateListConverter.fromAttribute('')).to.deep.equal([]);
  });
});
