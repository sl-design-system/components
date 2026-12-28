type Spellings = readonly [primary: string, ...alternatives: string[]];
type SpellingRules = Readonly<Partial<Record<string, Spellings>>>;

const defaultSpellings: SpellingRules = {
  ł: ['l'],
  ø: ['o', 'oe'],
  æ: ['ae'],
  œ: ['oe'],
  ß: ['ss'],
  ð: ['d'],
  þ: ['th']
};

function getSpellings(segment: string, rules: SpellingRules | undefined): Spellings {
  const letter = segment.toLocaleLowerCase().normalize('NFC'),
    spellings = rules?.[letter] ?? defaultSpellings[letter];

  if (spellings) return spellings;

  // Look up composed letters before removing marks, so a rule can distinguish ü from u.
  const folded = letter.replace(/ς/g, 'σ').normalize('NFD').replace(/\p{M}/gu, '');

  return rules?.[folded] ?? defaultSpellings[folded] ?? [folded];
}

type AlternateSpellings = { end: number; values: readonly string[] };

function findAlternateMatchEnd(
  text: string,
  needle: string,
  alternatives: ReadonlyMap<number, AlternateSpellings>,
  start: number
): number | undefined {
  const pending: Array<[textOffset: number, queryOffset: number]> = [[start, 0]],
    visited = new Set<string>();

  while (pending.length) {
    const [textOffset, queryOffset] = pending.pop()!;

    if (queryOffset === needle.length) return textOffset;

    const position = `${textOffset}:${queryOffset}`;

    if (visited.has(position)) continue;
    visited.add(position);

    const spellings = alternatives.get(textOffset);

    if (spellings) {
      for (const spelling of spellings.values) {
        if (needle.startsWith(spelling, queryOffset)) {
          pending.push([spellings.end, queryOffset + spelling.length]);
        }
      }
    }

    // Try the primary spelling first when both paths match at the same position.
    if (text[textOffset] === needle[queryOffset]) {
      pending.push([textOffset + 1, queryOffset + 1]);
    }
  }

  return undefined;
}

/** Match phrases without case, diacritics or repeated whitespace, retaining display offsets. */
export function matchSuggestion(
  label: string,
  query: string,
  spellingRules?: SpellingRules
): { start: number; end: number; prefix: boolean; complete: boolean } | undefined {
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' }),
    needle = Array.from(
      segmenter.segment(query),
      ({ segment }) => getSpellings(segment, spellingRules)[0]
    )
      .join('')
      .trim()
      .replace(/\s+/gu, ' ');

  if (!needle) return undefined;

  const starts: number[] = [],
    ends: number[] = [],
    alternatives = new Map<number, AlternateSpellings>();
  let text = '';

  for (const { segment, index } of segmenter.segment(label)) {
    const [primary, ...variants] = getSpellings(segment, spellingRules),
      textStart = text.length;

    for (const character of primary) {
      if (/\s/u.test(character) && text.endsWith(' ')) {
        ends[ends.length - 1] = index + segment.length;
        continue;
      }

      text += /\s/u.test(character) ? ' ' : character;
      for (let offset = 0; offset < character.length; offset++) {
        starts.push(index);
        ends.push(index + segment.length);
      }
    }

    if (variants.length) alternatives.set(textStart, { end: text.length, values: variants });
  }

  let index = text.indexOf(needle),
    last = index + needle.length - 1;

  if (alternatives.size) {
    const stop = index < 0 ? text.length : index;

    for (let start = 0; start < stop; start++) {
      if (text[start] !== needle[0] && !alternatives.has(start)) continue;

      const end = findAlternateMatchEnd(text, needle, alternatives, start);

      if (end !== undefined) {
        index = start;
        last = end - 1;
        break;
      }
    }
  }

  return index >= 0
    ? {
        start: starts[index],
        end: ends[last],
        prefix: index === 0,
        complete: ends[last] !== ends[last + 1]
      }
    : undefined;
}
