'use strict';

const postcss = require('postcss'),
  valueParser = require('postcss-value-parser');

function rawValue(declaration) {
  return declaration.raws.value?.raw ?? declaration.value;
}

function references(nodes) {
  return nodes.filter(node => node.type !== 'space' && node.type !== 'comment');
}

function variable(node) {
  if (node.type !== 'function' || node.value.toLowerCase() !== 'var') return;

  const nodes = references(node.nodes),
    name = nodes[0],
    comma = nodes.findIndex(item => item.type === 'div' && item.value === ',');

  if (!name || name.type !== 'word' || !name.value.startsWith('--')) return;
  return { name, fallback: comma === -1 ? undefined : nodes.slice(comma + 1) };
}

function createTheme(css, from) {
  const definitions = new Map(),
    resolved = new Set(),
    root = postcss.parse(css, { from });

  root.walkDecls(declaration => {
    if (!declaration.prop.startsWith('--')) return;
    const values = definitions.get(declaration.prop) ?? [];
    values.push(valueParser(rawValue(declaration)).nodes);
    definitions.set(declaration.prop, values);
  });

  function resolve(name, stack) {
    if (resolved.has(name)) return { ok: true };
    const cycleStart = stack.indexOf(name);
    if (cycleStart !== -1) return { ok: false, cycle: new Set(stack.slice(cycleStart)) };

    const values = definitions.get(name);
    if (!values) return { ok: false };

    const nextStack = [...stack, name];
    let cycle;
    for (const nodes of values) {
      const result = resolveNodes(nodes, nextStack);
      if (result.ok) {
        resolved.add(name);
        return result;
      }
      if (result.cycle) cycle = new Set([...(cycle ?? []), ...result.cycle]);
    }
    return { ok: false, cycle };
  }

  function resolveNodes(nodes, stack) {
    for (const node of nodes) {
      const ref = variable(node);
      if (ref) {
        const result = resolve(ref.name.value, stack);
        if (!result.ok) {
          if (result.cycle?.has(stack.at(-1)) || ref.fallback === undefined) return result;
          const fallback = resolveNodes(ref.fallback, stack);
          if (!fallback.ok) return fallback;
        }
      } else if (node.type === 'function') {
        const result = resolveNodes(node.nodes, stack);
        if (!result.ok) return result;
      }
    }
    return { ok: true };
  }

  return { definitions, resolve, resolveNodes };
}

function checkCss(css, theme, prefix, from) {
  const issues = [],
    root = postcss.parse(css, { from });

  root.walkDecls(declaration => {
    const value = rawValue(declaration),
      valueStart =
        declaration.source.start.offset + declaration.prop.length + declaration.raws.between.length;

    function inspect(nodes) {
      for (const node of nodes) {
        const ref = variable(node);
        if (ref) {
          const result = theme.resolve(ref.name.value, []);
          if (!result.ok) {
            const fallbackValid =
              ref.fallback !== undefined && theme.resolveNodes(ref.fallback, []).ok;
            if (!fallbackValid && ref.name.value.startsWith(prefix)) {
              issues.push({
                token: ref.name.value,
                reason: theme.definitions.has(ref.name.value) ? 'unresolvable' : 'undefined',
                start: valueStart + ref.name.sourceIndex,
                end: valueStart + ref.name.sourceEndIndex
              });
            }
            if (!fallbackValid && ref.fallback) inspect(ref.fallback);
          }
        } else if (node.type === 'function') {
          inspect(node.nodes);
        }
      }
    }

    inspect(valueParser(value).nodes);
  });

  return issues;
}

module.exports = { checkCss, createTheme };
