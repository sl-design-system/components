'use strict';

function tokenCompletionContext(css, offset) {
  const match = /\bvar\(\s*([\w-]*)$/i.exec(css.slice(0, offset));
  if (!match) return;

  const query = match[1],
    suffix = /^[\w-]*/.exec(css.slice(offset))[0];
  return { query, start: offset - query.length, end: offset + suffix.length };
}

function tokenCompletions(query, theme, prefix) {
  const search = query.toLowerCase().startsWith(prefix.toLowerCase())
      ? query.slice(prefix.length)
      : query,
    words = search.toLowerCase().split('-').filter(Boolean),
    tokens = [...theme.definitions.keys()].filter(
      name => name.startsWith(prefix) && words.every(word => name.toLowerCase().includes(word))
    );
  return tokens;
}

module.exports = { tokenCompletionContext, tokenCompletions };
