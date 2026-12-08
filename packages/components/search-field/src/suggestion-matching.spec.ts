import { describe, expect, it } from 'vitest';
import { matchSuggestion } from './suggestion-matching.js';

describe('matchSuggestion', () => {
  it('ignores combining marks of decomposable letters', () => {
    expect(matchSuggestion('Örebro', 'ore')).to.deep.equal({
      start: 0,
      end: 3,
      prefix: true,
      complete: true
    });
    expect(matchSuggestion('Ålesund', 'ales')?.end).to.equal(4);
  });

  it('matches letters without a decomposition through their Latin equivalent', () => {
    expect(matchSuggestion('Łódź', 'lodz')?.end).to.equal(4);
    expect(matchSuggestion('Søren', 'soren')?.end).to.equal(5);
  });

  it.each(['Søren', 'Soren', 'Soeren'])('should match Søren from %s', query => {
    expect(matchSuggestion('Søren', query)).to.deep.equal({
      start: 0,
      end: 5,
      prefix: true,
      complete: true
    });
  });

  it('should prefer a prefix match through oe over a later literal match', () => {
    expect(matchSuggestion('Søren Soeren', 'Soeren')).to.deep.equal({
      start: 0,
      end: 5,
      prefix: true,
      complete: true
    });
  });

  it('should accept both spellings in one query and preserve literal punctuation', () => {
    expect(matchSuggestion('Øresø (DK)', 'Oereso (DK)')?.end).to.equal(10);
    expect(matchSuggestion('Søren', 'S.*')).to.be.undefined;
    expect(matchSuggestion('Boer', 'Bor')).to.be.undefined;
  });

  it('should apply supplied spelling rules before removing accents', () => {
    expect(matchSuggestion('Frau Mu\u0308ller', 'Mueller', { ü: ['u', 'ue'] })).to.deep.equal({
      start: 5,
      end: 12,
      prefix: false,
      complete: true
    });
    expect(matchSuggestion('Muller', 'Mueller', { ü: ['u', 'ue'] })).to.be.undefined;
    expect(matchSuggestion('Müller', 'Mueller')).to.be.undefined;
  });

  it('should combine supplied spelling rules with the defaults', () => {
    expect(matchSuggestion('Århus\r\nSøren', 'Aarhus Soeren', { å: ['a', 'aa'] })).to.deep.equal({
      start: 0,
      end: 12,
      prefix: true,
      complete: true
    });
  });

  it('maps a partially typed letter expansion to the whole letter', () => {
    expect(matchSuggestion('Straße', 'stras')).to.deep.equal({
      start: 0,
      end: 5,
      prefix: true,
      complete: false
    });
  });
});
