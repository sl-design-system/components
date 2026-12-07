/**
 * Builds the content of each design token category page: an intro and a list of sections. Each
 * section has a `layout` that tells the template how to render its tokens:
 *
 * - `table`: a row per token with a preview, the CSS custom property and its value
 * - `cards`: a grid of cards with a large preview (elevation surfaces and shadows)
 * - `styles`: a card per text style, with a specimen and its properties
 * - `states`: the interactive opacity states, a row per variant
 * - `scale`: a grid of swatches (the opacity scale)
 * - `pairs`: background colors with their foreground color and the contrast between them
 * - `foregrounds`: foreground colors on the surface they are meant for
 * - `palette`: a row of swatches per color ramp
 *
 * Sections can be split into `groups`, each with an `<h3>` heading and its own tokens.
 */

/** T-shirt sizes, smallest first. */
const SIZES = ['none', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'];

/** Turns `accent-blue` into "Accent blue". */
function toTitle(name) {
  const text = name.replace(/-/g, ' ');

  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Sort key for a scale step: numeric steps first in numeric order, then t-shirt sizes from small to
 * large, then anything else.
 */
function stepKey(step) {
  if (/^\d+$/.test(step)) {
    return [0, Number(step)];
  } else if (SIZES.includes(step)) {
    return [1, SIZES.indexOf(step)];
  }

  return [2, 0];
}

/** Compares two tokens by the step at the end of their name (see `stepKey`). */
function byStep(a, b) {
  const [ga, va] = stepKey(a.step),
    [gb, vb] = stepKey(b.step);

  return ga - gb || va - vb || a.step.localeCompare(b.step);
}

/**
 * Evaluates a length such as `8px` or `calc( 24px + (8px + 16px) / 2 )` to a number of pixels.
 * Supports `+`, `-`, `*`, `/` and parentheses; anything else sorts last.
 */
function toPixels(value) {
  const tokens = value.replace(/^calc\((.*)\)$/, '$1').match(/\d*\.?\d+(px)?|[-+*/()]|\S/g) ?? [];
  let index = 0;

  const peek = () => tokens[index],
    next = () => tokens[index++];

  function factor() {
    const token = next();

    if (token === '(') {
      const result = sum();

      next(); // ")"

      return result;
    }

    return parseFloat(token);
  }

  function product() {
    let result = factor();

    while (peek() === '*' || peek() === '/') {
      result = next() === '*' ? result * factor() : result / factor();
    }

    return result;
  }

  function sum() {
    let result = product();

    while (peek() === '+' || peek() === '-') {
      result = next() === '+' ? result + product() : result - product();
    }

    return result;
  }

  const result = sum();

  return index === tokens.length && Number.isFinite(result) ? result : Number.POSITIVE_INFINITY;
}

/** Compares two tokens by their value in pixels, then by name. */
function byPixels(a, b) {
  return toPixels(a.value) - toPixels(b.value) || a.short.localeCompare(b.short);
}

/** Sorts tokens in the given order of their short names; tokens not listed go last. */
function inOrder(tokens, order) {
  const index = short => (order.includes(short) ? order.indexOf(short) : order.length);

  return [...tokens].sort((a, b) => index(a.short) - index(b.short));
}

/** Wraps text in `<code>`, for use in descriptions. */
const code = text => `<code>${text}</code>`;

// --- Colors and contrast ---------------------------------------------------------------------

/** Parses `#rgb`, `#rrggbb` or `#rrggbbaa` into `[r, g, b, a]`, with channels from 0 to 1. */
function parseColor(hex) {
  let digits = hex.replace('#', '');

  if (digits.length <= 4) {
    digits = [...digits].map(digit => digit + digit).join('');
  }

  const [r, g, b, a = 255] = digits.match(/../g).map(pair => parseInt(pair, 16));

  return [r / 255, g / 255, b / 255, a / 255];
}

/** Places a color with the given extra opacity over an opaque backdrop. */
function composite(color, backdrop, opacity = 1) {
  const [r, g, b, a] = color,
    alpha = a * opacity;

  return [
    r * alpha + backdrop[0] * (1 - alpha),
    g * alpha + backdrop[1] * (1 - alpha),
    b * alpha + backdrop[2] * (1 - alpha),
    1
  ];
}

/** The relative luminance of an opaque color, as defined by WCAG. */
function luminance([r, g, b]) {
  const channel = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** The WCAG contrast ratio between two opaque colors. */
function contrastRatio(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);

  return (light + 0.05) / (dark + 0.05);
}

/** The WCAG level a contrast ratio meets for text. */
function contrastRating(ratio) {
  if (ratio >= 4.5) {
    return { label: 'AA', level: 'aa' };
  } else if (ratio >= 3) {
    return { label: 'AA large', level: 'aa-large' };
  }

  return { label: 'Low', level: 'low' };
}

/**
 * The foreground color to show on each general background (one without a family, such as
 * `--sl-color-background-bold`).
 */
const GENERAL_FOREGROUNDS = {
  bold: 'bold',
  disabled: 'disabled',
  highlight: 'bold',
  'input-interactive': 'bold',
  'input-plain': 'plain',
  'interactive-bold': 'bold',
  'interactive-plain': 'bold',
  subtle: 'bold'
};

/** Backgrounds that are not part of a family, shown in the "General" group. */
const GENERAL_BACKGROUNDS = [
  'bold',
  'disabled',
  'highlight',
  'input-interactive',
  'input-plain',
  'subtle'
];

/** Splits a background name such as `accent-blue-interactive-bold` into family and variant. */
function splitBackground(short) {
  const accent = short.match(/^(accent-[a-z]+)-(.+)$/);

  if (accent) {
    return { family: accent[1], variant: accent[2] };
  } else if (GENERAL_BACKGROUNDS.includes(short)) {
    return { family: 'general', variant: short };
  } else if (short.startsWith('interactive-')) {
    return { family: 'interactive', variant: short };
  }

  const [family, ...rest] = short.split('-');

  return { family, variant: rest.join('-') };
}

/** Builds the "Background and foreground" groups, with a foreground and contrast per background. */
function backgroundPairs(tokens) {
  const byName = new Map(tokens.map(token => [token.short, token])),
    white = parseColor('#ffffff'),
    inverted = parseColor(byName.get('palette-grey-900')?.value ?? '#191418'),
    groups = new Map(),
    paired = new Set();

  for (const token of tokens.filter(t => t.short.startsWith('background-'))) {
    const short = token.short.slice('background-'.length),
      { family, variant } = splitBackground(short),
      hasFamily = family !== 'general' && family !== 'interactive',
      onBold = ['bold', 'interactive-bold'].includes(variant),
      foregroundName = hasFamily
        ? `foreground-${family}-${onBold ? 'onBold' : 'bold'}`
        : `foreground-${GENERAL_FOREGROUNDS[variant]}`,
      foreground = byName.get(foregroundName),
      hover = variant.includes('interactive'),
      plain = variant.endsWith('plain'),
      surface = family === 'inverted' ? inverted : white;

    // Hover tokens are overlays: they are drawn on top of the component they belong to.
    let base = null;
    if (hover) {
      const baseName = hasFamily
        ? `background-${family}-${plain ? 'subtlest' : 'bold'}`
        : plain
          ? null
          : 'background-bold';

      base = baseName ? byName.get(baseName) : null;
    }

    const opacity = hover ? (plain ? 0.15 : 0.2) : 1,
      backdrop = base ? composite(parseColor(base.value), surface) : surface,
      background = composite(parseColor(token.value), backdrop, opacity),
      text = foreground ? composite(parseColor(foreground.value), background) : null,
      ratio = text ? contrastRatio(background, text) : null;

    if (foreground) {
      paired.add(foreground.short);
    }

    const title = family === 'general' ? 'General' : toTitle(family);

    if (!groups.has(title)) {
      groups.set(title, []);
    }

    groups.get(title).push({
      ...token,
      label: short,
      foreground: foreground && {
        ...foreground,
        label: foreground.short.slice('foreground-'.length)
      },
      hover,
      base,
      opacityVariable: hover ? `--sl-opacity-interactive-${plain ? 'plain' : 'bold'}-hover` : null,
      surface: family === 'inverted' ? 'inverted' : 'default',
      contrast: ratio && { ratio: ratio.toFixed(2), ...contrastRating(ratio) }
    });
  }

  // Accent families first, then "General", then the other families.
  const rank = title => (title.startsWith('Accent') ? 0 : title === 'General' ? 1 : 2);

  return {
    paired,
    groups: [...groups.entries()]
      .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
      .map(([title, items]) => ({ title, items }))
  };
}

/** Groups tokens by a function that returns the group title, sorted by title. */
function groupBy(tokens, titleOf, sort = (a, b) => a.short.localeCompare(b.short)) {
  const groups = new Map();

  for (const token of tokens) {
    const title = titleOf(token);

    if (!groups.has(title)) {
      groups.set(title, []);
    }

    groups.get(title).push(token);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, items]) => ({ title, items: items.sort(sort) }));
}

function colorPage(tokens) {
  const { paired, groups } = backgroundPairs(tokens),
    withPrefix = prefix =>
      tokens
        .filter(t => t.short.startsWith(`${prefix}-`))
        .map(t => ({ ...t, label: t.short.slice(prefix.length + 1) })),
    onDark = label => label.startsWith('inverted') || label.endsWith('onInverted');

  const foregrounds = withPrefix('foreground')
    .filter(t => !paired.has(t.short))
    .map(t => ({ ...t, surface: onDark(t.label) ? 'inverted' : 'default' }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const borders = withPrefix('border').map(t => ({
    ...t,
    preview: 'border',
    surface: onDark(t.label) ? 'inverted' : 'default'
  }));

  const links = withPrefix('link').map(t => ({
    ...t,
    preview: 'link',
    surface: onDark(t.label) ? 'inverted' : 'default'
  }));

  const ramps = groupBy(
    withPrefix('palette').map(t => ({ ...t, step: t.label.split('-')[1] })),
    t => toTitle(t.label.split('-')[0]),
    byStep
  );

  const other = [
    { title: 'Blanket', prefix: 'blanket', preview: 'blanket' },
    { title: 'Shadow', prefix: 'shadow', preview: 'swatch' },
    { title: 'Skeleton', prefix: 'skeleton', preview: 'swatch' }
  ].map(({ title, prefix, preview }) => ({
    title,
    items: withPrefix(prefix).map(t => ({ ...t, preview }))
  }));

  other.push({
    title: 'Basic',
    items: tokens
      .filter(t => ['black', 'transparent', 'white'].includes(t.short))
      .map(t => ({ ...t, preview: 'swatch' }))
  });

  return {
    intro:
      'Color tokens are named after the role a color plays, not after the color itself. Use the semantic tokens (background, foreground, border and link) in components; the palette is the set of raw colors they are built from.',
    sections: [
      {
        title: 'Background and foreground',
        description: `Fills for surfaces, components and states, each shown with the foreground color meant for text and icons on it, and the contrast between the two. Tokens marked <em>Hover</em> are overlays: they are layered on top of a component at the hover opacity. Names are shown without the ${code('--sl-color-background-')} prefix.`,
        layout: 'pairs',
        groups
      },
      {
        title: 'Other foreground colors',
        description: `Text and icon colors that are not tied to one background, shown on the surface they are meant for. Names are shown without the ${code('--sl-color-foreground-')} prefix.`,
        layout: 'foregrounds',
        items: foregrounds
      },
      {
        title: 'Border',
        description: `Outlines of inputs, cards and dividers. Names are shown without the ${code('--sl-color-border-')} prefix.`,
        layout: 'table',
        previewWidth: 120,
        groups: groupBy(borders, t =>
          t.label.startsWith('accent-')
            ? toTitle(t.label.split('-').slice(0, 2).join('-'))
            : toTitle(t.label.split('-')[0])
        )
      },
      {
        title: 'Link',
        description: `Colors for each link state. Names are shown without the ${code('--sl-color-link-')} prefix.`,
        layout: 'table',
        previewWidth: 120,
        items: links.sort((a, b) => a.label.localeCompare(b.label))
      },
      {
        title: 'Palette',
        description:
          'The raw color ramps, from the lightest step (050) to the darkest (900). Prefer a semantic token; use the palette only when no role fits.',
        layout: 'palette',
        groups: ramps
      },
      {
        title: 'Other',
        description:
          'Overlays behind dialogs, shadow colors, skeleton loaders and the basic colors.',
        layout: 'table',
        previewWidth: 120,
        groups: other
      }
    ]
  };
}

// --- Text styles -----------------------------------------------------------------------------

/** Sample text per group of text styles. */
const SPECIMENS = {
  body: 'Every pupil learns at their own pace, and good tools help them along the way.',
  caption: 'Updated 2 minutes ago',
  display: 'Learn, develop, deploy',
  heading: 'Made for the classroom',
  input: 'Search for a lesson',
  label: 'Assignment due Friday',
  text: 'Every pupil learns at their own pace, and good tools help them along the way.',
  title: 'Chapter 3: Fractions'
};

/** Turns `1%` letter spacing (as exported from Figma) into `0.01em`, which CSS understands. */
function toLetterSpacing(value) {
  return value.endsWith('%') ? `${parseFloat(value) / 100}em` : value;
}

/**
 * Collects the properties of each text style (`<group>-<size>[-<variant>]-<property>`) into a card
 * per style, grouped by the first segment.
 */
function textStyles(tokens, { specimens = SPECIMENS } = {}) {
  const styles = new Map();

  for (const token of tokens) {
    const segments = token.short.split('-'),
      property = segments.pop(),
      name = segments.join('-');

    if (!styles.has(name)) {
      styles.set(name, { name, title: toTitle(name), properties: [] });
    }

    styles.get(name).properties.push({ ...token, property });
  }

  const sizeOf = style => style.name.split('-')[1];

  for (const style of styles.values()) {
    const get = property => style.properties.find(p => p.property === property);

    style.properties.sort((a, b) => a.property.localeCompare(b.property));
    style.fontSize = get('fontSize')?.value;
    style.lineHeight = get('lineHeight')?.value;
    style.letterSpacing = get('letterSpacing') && toLetterSpacing(get('letterSpacing').value);
    style.specimen = specimens[style.name.split('-')[0]];

    // The specimen is set in the style's own tokens. Letter spacing is exported as a percentage,
    // which CSS doesn't support, so that one uses the converted value instead.
    style.css = style.properties
      .map(({ property, cssVariable }) => {
        const name = property.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

        return `${name}: ${property === 'letterSpacing' ? style.letterSpacing : `var(${cssVariable})`}`;
      })
      .join('; ');
  }

  return groupBy(
    [...styles.values()],
    style => toTitle(style.name.split('-')[0]),
    (a, b) => {
      const [ga, va] = stepKey(sizeOf(a)),
        [gb, vb] = stepKey(sizeOf(b));

      return ga - gb || va - vb || a.name.localeCompare(b.name);
    }
  );
}

function textPage(tokens) {
  const withoutNew = tokens.map(t => ({ ...t, short: t.short.replace(/^new-/, '') })),
    isTable = t => t.short.startsWith('icon-') || t.short.startsWith('typeset-'),
    groups = textStyles(
      withoutNew.filter(t => !isTable(t)),
      { specimens: { ...SPECIMENS, heading: 'Learn, develop, deploy' } }
    );

  const sections = groups.map(group => ({
    title: group.title,
    layout: 'styles',
    items: group.items
  }));

  sections.splice(2, 0, {
    title: 'Icon',
    description: 'The icon font, in its outline and solid styles.',
    layout: 'table',
    previewWidth: 100,
    items: withoutNew
      .filter(t => t.short.startsWith('icon-'))
      .map(t => ({ ...t, preview: t.short.includes('solid') ? 'iconSolid' : 'iconOutline' }))
  });

  sections.push({
    title: 'Typeset',
    description: 'The building blocks the other text tokens refer to.',
    layout: 'table',
    previewWidth: 100,
    items: withoutNew
      .filter(t => t.short.startsWith('typeset-'))
      .map(t => ({
        ...t,
        preview: t.short.includes('fontFamily-icon')
          ? 'iconSolid'
          : t.short.includes('fontFamily')
            ? 'typeface'
            : 'weight'
      }))
  });

  return {
    intro:
      'Text tokens describe a complete text style: its typeface, size, weight and line height. Each sample below is set in its style; the stripes behind it show the line height.',
    sections
  };
}

function typographyPage(tokens) {
  return {
    intro:
      'The complete type scale, from large display text to small captions. Each style combines a typeface, size, weight, letter spacing and line height; the stripes behind each sample show the line height.',
    sections: textStyles(tokens).map(group => ({
      title: group.title,
      layout: 'styles',
      items: group.items
    }))
  };
}

// --- Other categories ------------------------------------------------------------------------

/** Selects the tokens whose short name matches, with the step after the prefix and a preview. */
function select(tokens, pattern, preview) {
  return tokens
    .filter(t => pattern.test(t.short))
    .map(t => ({ ...t, step: t.short.replace(pattern, ''), preview }));
}

function animationPage(tokens) {
  const duration = t => parseFloat(t.value);

  return {
    intro:
      'Durations and easing curves keep motion consistent and calm. Shorter durations are for small changes such as a hover; longer ones for elements that enter or leave the screen.',
    sections: [
      {
        title: 'Duration',
        description: 'The dot moves back and forth using each duration, with the standard easing.',
        layout: 'table',
        previewWidth: 160,
        items: select(tokens, /^(.*-)?duration(-|$)/, 'duration').sort(
          (a, b) => duration(a) - duration(b) || a.short.localeCompare(b.short)
        )
      },
      {
        title: 'Easing',
        description: `How a movement speeds up and slows down. ${code('ease-in-out')} starts slowly, speeds up and slows down again at the end.`,
        layout: 'table',
        previewWidth: 100,
        items: select(tokens, /^(.*-)?easing(-|$)/, 'easing')
      }
    ]
  };
}

function elevationPage(tokens) {
  const surfaces = select(tokens, /^surface-(?!shadow)/, 'surface').map(t => {
    const [level, name] = t.step.split('-');

    return {
      ...t,
      label: `${toTitle(level)} · ${name}`,
      raised: level === 'raised',
      dark: ['inverted', 'primary'].includes(name)
    };
  });

  return {
    intro:
      'Elevation shows how surfaces stack. The base is the page itself; raised surfaces such as cards and menus sit on top of it, and shadows make overlays stand out from what is behind them.',
    sections: [
      {
        title: 'Surfaces',
        description:
          'Background colors for each layer. Raised surfaces are shown with the overlay shadow to make the stacking visible.',
        layout: 'cards',
        items: surfaces
      },
      {
        title: 'Shadows',
        description: `Use ${code('sm')} for small raised elements, ${code('overflow')} to show that content scrolls underneath, and ${code('overlay')} for popovers, menus and dialogs.`,
        layout: 'cards',
        items: select(tokens, /^shadow-/, 'shadow')
      },
      {
        title: 'Shadow color',
        layout: 'table',
        previewWidth: 80,
        items: select(tokens, /^surface-shadow$/, 'swatch')
      }
    ]
  };
}

function fontWeightPage(tokens) {
  return {
    intro:
      'How thick the letters are. Use the named weights in components; the numeric scale lists every weight the tokens can refer to.',
    sections: [
      {
        title: 'Named weights',
        description:
          'These map to the weights our typefaces are loaded in. Regular is for running text, semi-bold for labels and emphasis, bold for headings.',
        layout: 'table',
        previewWidth: 220,
        items: select(tokens, /^(?=[a-z])/i, 'weight').sort(
          (a, b) => Number(a.value) - Number(b.value)
        )
      },
      {
        title: 'Scale',
        description:
          'Every step from thin (100) to extra black (950). Not every typeface has a file for each weight; the browser then uses the closest one it has.',
        layout: 'table',
        previewWidth: 220,
        items: select(tokens, /^(?=\d)/, 'weight').sort(byStep)
      }
    ]
  };
}

function iconPage(tokens) {
  return {
    intro:
      'The size of icons, from 2xs to 4xl. Match the icon size to the text next to it, so the icon and the label look balanced.',
    sections: [
      {
        title: 'Tokens',
        layout: 'table',
        previewWidth: 100,
        items: select(tokens, /^size-/, 'icon').sort(byStep)
      }
    ]
  };
}

function opacityPage(tokens) {
  const base = inOrder(
    tokens.filter(t => /^[a-z]+$/.test(t.short)).map(t => ({ ...t, preview: 'opacity' })),
    ['bold', 'moderate', 'subtle', 'subtlest', 'muted', 'disabled']
  );

  const states = [
    { variant: 'bold', title: 'Bold', description: 'A dark layer on top of light components' },
    { variant: 'plain', title: 'Plain', description: 'A colored layer on top of plain components' },
    { variant: 'reversed', title: 'Reversed', description: 'On dark backgrounds' }
  ].map(row => ({
    ...row,
    states: ['idle', 'hover', 'active'].map(state => ({
      state,
      title: toTitle(state),
      ...tokens.find(t => t.short === `interactive-${row.variant}-${state}`)
    }))
  }));

  const scale = select(tokens, /^new-/, 'opacity').sort(
    (a, b) => Number(a.value) - Number(b.value)
  );

  return {
    intro:
      'How see-through an element is, from 0 (invisible) to 1 (solid). The checkerboard behind each preview shows how much of the background shines through.',
    sections: [
      { title: 'Base', layout: 'table', previewWidth: 120, items: base },
      {
        title: 'Interactive states',
        description:
          "Layered over a component to show hover and active states. Each cell shows the overlay at that state's opacity.",
        layout: 'states',
        items: states
      },
      {
        title: 'Scale',
        description: `The full opacity scale, from ${code('50')} (0.02) to ${code('1000')} (1). Each step is a token named ${code('--sl-opacity-new-')} followed by the step, for example ${code('--sl-opacity-new-500')}.`,
        layout: 'scale',
        items: scale
      }
    ]
  };
}

function sizePage(tokens) {
  return {
    intro:
      'Fixed sizes for the parts of a component: its width and height, the roundness of its corners, the thickness of its borders and the size of its text and icons.',
    sections: [
      {
        title: 'Scale',
        description: `The core size scale for width and height. It is based on 8px: ${code('100')} is 8px, ${code('200')} is 16px and ${code('050')} is 4px.`,
        layout: 'table',
        previewWidth: 100,
        items: select(tokens, /^(?=\d+$)/, 'size').sort(byStep)
      },
      {
        title: 'Border radius',
        description: `How round the corners are. ${code('default')} is used for most components, ${code('full')} for pills and circles.`,
        layout: 'table',
        previewWidth: 100,
        items: inOrder(
          select(tokens, /^borderRadius-/, 'radius'),
          ['none', 'sm', 'md', 'lg', 'xl', 'full', 'child', 'default'].map(s => `borderRadius-${s}`)
        )
      },
      {
        title: 'Border width',
        description: 'The thickness of borders and focus rings.',
        layout: 'table',
        previewWidth: 100,
        items: inOrder(select(tokens, /^borderWidth-/, 'borderWidth'), ['borderWidth-none'])
      },
      {
        title: 'Focus outline',
        description: 'The outline that shows which element has keyboard focus.',
        layout: 'table',
        previewWidth: 100,
        items: select(tokens, /^outline/, 'outline')
      },
      {
        title: 'Font size',
        description: 'Font sizes, shown at their actual size.',
        layout: 'table',
        previewWidth: 120,
        items: [
          ...select(tokens, /^font-/, 'fontSize').sort(byStep),
          ...inOrder(
            select(tokens, /^text-new-/, 'fontSize'),
            [
              'body-sm',
              'heading-sm',
              'body-md',
              'heading-md',
              'body-lg',
              'heading-lg',
              'heading-xl',
              'heading-2xl'
            ].map(s => `text-new-${s}`)
          )
        ]
      },
      {
        title: 'Line height',
        description: 'The height of one line of text. The shaded band is the line.',
        layout: 'table',
        previewWidth: 120,
        items: select(tokens, /^lineHeight-/, 'lineHeight').sort(byStep)
      },
      {
        title: 'Icon size',
        description: 'Sizes for icons drawn with the icon font.',
        layout: 'table',
        previewWidth: 100,
        items: [
          ...select(tokens, /^icon-font-/, 'icon'),
          ...select(tokens, /^new-icon-/, 'icon')
        ].sort(byStep)
      },
      {
        title: 'Other',
        layout: 'table',
        previewWidth: 100,
        items: select(tokens, /^(?=(none|full)$)/, 'none')
      }
    ]
  };
}

function spacePage(tokens) {
  return {
    intro:
      'The space between elements: padding inside a component, and the gap between components. The striped area in each preview is the space itself.',
    sections: [
      {
        title: 'Scale',
        description: `The core spacing scale. It is based on 8px: ${code('100')} is 8px, ${code('200')} is 16px and ${code('050')} is 4px.`,
        layout: 'table',
        previewWidth: 140,
        items: select(tokens, /^(?=\d+$)/, 'space').sort(byStep)
      },
      {
        title: 'Adaptive',
        description:
          'Spacing that can change with the density of the interface, for example in a compact table.',
        layout: 'table',
        previewWidth: 140,
        items: select(tokens, /^adaptive-/, 'space').sort(byStep)
      },
      {
        title: 'Static',
        description: 'Spacing that stays the same in every density.',
        layout: 'table',
        previewWidth: 140,
        items: select(tokens, /^static-/, 'space').sort(byStep)
      },
      {
        title: 'Component spacing',
        description: 'Named spacing used by specific components and layouts.',
        layout: 'table',
        previewWidth: 140,
        items: select(tokens, /^new-/, 'space').sort(byPixels)
      },
      {
        title: 'Other',
        layout: 'table',
        previewWidth: 140,
        items: select(tokens, /^(?=(none|full|offset-default)$)/, 'space').map(t =>
          t.short === 'full' ? { ...t, preview: 'none' } : t
        )
      }
    ]
  };
}

const PAGES = {
  animation: animationPage,
  color: colorPage,
  elevation: elevationPage,
  fontWeight: fontWeightPage,
  icon: iconPage,
  opacity: opacityPage,
  size: sizePage,
  space: spacePage,
  text: textPage,
  typography: typographyPage
};

/**
 * Builds the page content for a category. Each token gets a `short` name: its CSS custom property
 * without the `--sl-<category>-` prefix.
 */
export function buildTokenPage(category, tokens) {
  const prefix = `--sl-${category}-`,
    withShort = tokens.map(token => ({ ...token, short: token.cssVariable.slice(prefix.length) }));

  return (
    PAGES[category]?.(withShort) ?? {
      sections: [{ title: 'Tokens', layout: 'table', previewWidth: 80, items: withShort }]
    }
  );
}
