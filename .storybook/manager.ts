import { createElement } from 'react';
import { Select } from 'storybook/internal/components';
import { addons, types, useGlobalTypes, useGlobals } from 'storybook/manager-api';
import { create } from 'storybook/theming';
import { color } from 'storybook/theming/emotion';

const theme = create({
  base: 'light',
  brandImage: 'https://sanomalearning.design/assets/logo-black.svg'
});

const baseStyle = {
  borderRadius: 2,
  fontSize: 14,
  fontWeight: 'normal',
  lineHeight: '20px',
  paddingBlock: 0,
  paddingInline: 6
};

const display = {
  sidebar: [
    { type: 'group', skipInherited: false },
    { type: 'component', skipInherited: true }
  ]
};

// Add keyboard shortcuts for expand/collapse all
document.addEventListener('keydown', event => {
  // Don't trigger shortcuts when typing in input fields
  const target = event.target as HTMLElement;
  if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
    return;
  }

  // Ctrl/Cmd + Shift + E: Expand All
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'KeyE') {
    event.preventDefault();
    (window as any).storybookExpandAll?.();
  }
  // Ctrl/Cmd + Shift + C: Collapse All
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.code === 'KeyC') {
    event.preventDefault();
    (window as any).storybookCollapseAll?.();
  }
});

const SubthemeTool = () => {
  const [globals, updateGlobals] = useGlobals(),
    // Extra data on the subtheme global type, set in preview.ts (not part of Storybook's GlobalTypes)
    { subthemes } = (useGlobalTypes().subtheme ?? {}) as {
      subthemes?: Record<string, string[]>;
    },
    theme = (globals.theme as string | undefined) ?? 'sanoma-learning',
    values = subthemes?.[theme];

  if (!values) {
    return null;
  }

  const current = values.includes(globals.subtheme as string)
    ? (globals.subtheme as string)
    : undefined;

  return createElement(
    Select,
    {
      // Select is uncontrolled, so remount it when the theme or value changes elsewhere
      key: `${theme}-${current}`,
      ariaLabel: 'Subtheme',
      tooltip: 'Subtheme',
      defaultOptions: current ? [current] : [],
      options: values.map(value => ({
        title: value.charAt(0).toUpperCase() + value.slice(1),
        value
      })),
      resetLabel: 'Default',
      onReset: () => updateGlobals({ subtheme: undefined }),
      onSelect: value => updateGlobals({ subtheme: value })
    },
    'Subtheme'
  );
};

addons.register('sl/subtheme', () => {
  // Tools render in insertion order; defer so this is added after the core globals toolbar
  queueMicrotask(() => {
    addons.add('sl/subtheme/tool', {
      title: 'Subtheme',
      type: types.TOOL,
      render: () => createElement(SubthemeTool)
    });
  });
});

/**
 * Storybook only checks `collapsedRoots.includes(rootId)`, so an array that matches every id starts
 * all roots collapsed, including roots added later. Folders below the roots already start
 * collapsed; the selected story's folders still open.
 */
class AllRoots extends Array<string> {
  override includes(): boolean {
    return true;
  }
}

addons.setConfig({
  ui: {
    enableShortcuts: false
  },
  sidebar: {
    // Keep the roots expanded during local development
    collapsedRoots: location.hostname === 'localhost' ? [] : new AllRoots()
  },
  theme,
  tagBadges: [
    {
      tags: 'stable',
      badge: {
        text: 'Stable',
        style: {
          ...baseStyle,
          background: `color-mix(in srgb, ${color.positive}, transparent 80%)`,
          color: `color-mix(in srgb, ${color.darker} 70%, ${color.positive})`
        }
      },
      display
    },
    {
      tags: 'preview',
      badge: {
        text: 'Preview',
        style: {
          ...baseStyle,
          background: `color-mix(in srgb, ${color.secondary}, transparent 80%)`,
          color: `color-mix(in srgb, ${color.darker} 70%, ${color.secondary})`
        }
      },
      display
    },
    {
      tags: 'draft',
      badge: {
        text: 'Draft',
        style: {
          ...baseStyle,
          background: `color-mix(in srgb, ${color.darker}, transparent 80%)`,
          color: color.darker
        }
      },
      display
    },
    {
      tags: {
        prefix: /^v$/i
      },
      badge: ({ getTagSuffix, tag }: { getTagSuffix: (tag: string) => string; tag: string }) => {
        const version = getTagSuffix(tag);

        return {
          text: `v${version}`,
          style: {
            ...baseStyle,
            background: `color-mix(in srgb, ${color.darker}, transparent 80%)`,
            color: color.darker
          }
        };
      },
      display: {
        sidebar: false,
        toolbar: true
      }
    }
  ]
});
