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

function findCyclicTokens(definitions) {
  const dependencies = new Map(),
    indices = new Map(),
    lowLinks = new Map(),
    stack = [],
    active = new Set(),
    cyclic = new Set();
  let index = 0;

  for (const [name, values] of definitions) {
    const refs = new Set();
    for (const nodes of values) {
      valueParser.walk(nodes, node => {
        const ref = variable(node);
        if (ref) refs.add(ref.name.value);
      });
    }
    dependencies.set(name, refs);
  }

  // Strongly connected components include references in otherwise unused fallbacks.
  function visit(name) {
    indices.set(name, index);
    lowLinks.set(name, index++);
    stack.push(name);
    active.add(name);

    for (const dependency of dependencies.get(name)) {
      if (!dependencies.has(dependency)) continue;
      if (!indices.has(dependency)) {
        visit(dependency);
        lowLinks.set(name, Math.min(lowLinks.get(name), lowLinks.get(dependency)));
      } else if (active.has(dependency)) {
        lowLinks.set(name, Math.min(lowLinks.get(name), indices.get(dependency)));
      }
    }

    if (lowLinks.get(name) !== indices.get(name)) return;
    const component = [];
    let member;
    do {
      member = stack.pop();
      active.delete(member);
      component.push(member);
    } while (member !== name);

    if (component.length > 1 || dependencies.get(name).has(name)) {
      for (const token of component) cyclic.add(token);
    }
  }

  for (const name of dependencies.keys()) {
    if (!indices.has(name)) visit(name);
  }
  return cyclic;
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

  const cyclic = findCyclicTokens(definitions);

  function resolve(name) {
    if (cyclic.has(name)) return { ok: false };
    if (resolved.has(name)) return { ok: true };

    const values = definitions.get(name);
    if (!values) return { ok: false };

    for (const nodes of values) {
      const result = resolveNodes(nodes);
      if (result.ok) {
        resolved.add(name);
        return result;
      }
    }
    return { ok: false };
  }

  function resolveNodes(nodes, localDefinitions) {
    for (const node of nodes) {
      const ref = variable(node);
      if (ref) {
        if (localDefinitions?.has(ref.name.value)) continue;
        const result = resolve(ref.name.value);
        if (!result.ok) {
          if (ref.fallback === undefined) return result;
          const fallback = resolveNodes(ref.fallback, localDefinitions);
          if (!fallback.ok) return fallback;
        }
      } else if (node.type === 'function') {
        const result = resolveNodes(node.nodes, localDefinitions);
        if (!result.ok) return result;
      }
    }
    return { ok: true };
  }

  return { definitions, resolve, resolveNodes };
}

function checkCss(css, theme, prefix, from) {
  const issues = [],
    root = postcss.parse(css, { from }),
    localDefinitions = new Set();

  root.walkDecls(declaration => {
    if (declaration.prop.startsWith('--')) localDefinitions.add(declaration.prop);
  });

  root.walkDecls(declaration => {
    const value = rawValue(declaration),
      valueStart =
        declaration.source.start.offset + declaration.prop.length + declaration.raws.between.length;

    function inspect(nodes) {
      for (const node of nodes) {
        const ref = variable(node);
        if (ref) {
          if (localDefinitions.has(ref.name.value)) continue;
          const result = theme.resolve(ref.name.value);
          if (!result.ok) {
            const fallbackValid =
              ref.fallback !== undefined && theme.resolveNodes(ref.fallback, localDefinitions).ok;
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
