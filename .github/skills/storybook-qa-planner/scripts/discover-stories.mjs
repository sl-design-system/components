#!/usr/bin/env node
/**
 * Lists the stories of a deployed (or local) Storybook, for both Storybooks of this repository: the
 * Web Components one at <base>/ and the Angular one at <base>/angular/.
 *
 * Node discover-stories.mjs <base-url> [--match <regex>] [--angular-url <url>] [--no-angular]
 * [--format json|table]
 *
 * <base-url> is for example https://3907.d12llnftm5436p.amplifyapp.com or http://localhost:6006.
 * Output (stdout) is JSON: { sources: [...], stories: [{ id, title, name, storybook, url, iframeUrl
 * }] }. Stories come from the Storybook's own index.json, so every ID listed here exists in that
 * build.
 */
const args = process.argv.slice(2);
const flag = name => args.includes(name);
const option = name => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};

const positional = args.filter(
  (a, i) =>
    !a.startsWith('--') &&
    !(i > 0 && ['--match', '--angular-url', '--format'].includes(args[i - 1]))
);
const base = positional[0]?.replace(/\/$/, '');

if (!base) {
  console.error(
    'Usage: node discover-stories.mjs <base-url> [--match <regex>] [--angular-url <url>] [--no-angular] [--format json|table]'
  );
  process.exit(2);
}

const match = option('--match') ? new RegExp(option('--match'), 'i') : undefined;
const angularBase = (option('--angular-url') ?? `${base}/angular`).replace(/\/$/, '');

async function fetchIndex(root) {
  const errors = [];

  for (const file of ['index.json', 'stories.json']) {
    try {
      const response = await fetch(`${root}/${file}`, { signal: AbortSignal.timeout(20_000) });

      if (!response.ok) {
        errors.push(`${root}/${file}: HTTP ${response.status}`);
        continue;
      }

      const body = await response.json();

      if (body.entries || body.stories) {
        return { entries: Object.values(body.entries ?? body.stories), error: undefined };
      }

      errors.push(`${root}/${file}: no "entries" in response`);
    } catch (error) {
      errors.push(`${root}/${file}: ${error.message}`);
    }
  }

  return { entries: [], error: errors.join('; ') };
}

const targets = [{ storybook: 'Web Components', root: base }];

if (!flag('--no-angular')) {
  targets.push({ storybook: 'Angular', root: angularBase });
}

const sources = [];
const stories = [];

for (const { storybook, root } of targets) {
  const { entries, error } = await fetchIndex(root);
  const found = entries
    .filter(entry => (entry.type ?? 'story') === 'story')
    .filter(entry => !match || match.test(entry.id) || match.test(entry.title ?? ''));

  sources.push({ storybook, root, available: !error, storyCount: found.length, error });

  for (const entry of found) {
    stories.push({
      id: entry.id,
      title: entry.title,
      name: entry.name,
      storybook,
      url: `${root}/?path=/story/${entry.id}`,
      iframeUrl: `${root}/iframe.html?id=${entry.id}&viewMode=story`
    });
  }
}

if (option('--format') === 'table') {
  for (const s of sources) {
    console.log(
      `# ${s.storybook}: ${s.available ? `${s.storyCount} stories` : `unavailable (${s.error})`}`
    );
  }

  for (const s of stories) {
    console.log(`${s.storybook}\t${s.id}\t${s.title} / ${s.name}\t${s.url}`);
  }
} else {
  console.log(JSON.stringify({ sources, stories }, null, 2));
}

// Exit 1 only if no Storybook could be read at all.
process.exit(sources.some(s => s.available) ? 0 : 1);
