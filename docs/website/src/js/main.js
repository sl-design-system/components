import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
import 'invokers-polyfill';
import './theme.js';
import './icons.js';
import {
  faAlignJustify,
  faAlignLeft,
  faAlignRight,
  faArrowRight,
  faArrowUpRightFromSquare,
  faArrowUpShortWide,
  faBars,
  faBold,
  faBook,
  faChevronRight,
  faClipboard,
  faCode,
  faCopy,
  faCube,
  faEllipsis,
  faEnvelope,
  faFileLines,
  faFloppyDisk,
  faFolder,
  faFolderOpen,
  faGear,
  faGlobe,
  faItalic,
  faLanguage,
  faList,
  faPen,
  faRectanglesMixed,
  faRocket,
  faRotateLeft,
  faRotateRight,
  faScissors,
  faScrewdriverWrench,
  faServer,
  faShapes,
  faTableCells,
  faTableRows,
  faTrash,
  faUnderline,
  faUniversalAccess,
  faXmark
} from '@fortawesome/pro-regular-svg-icons';
import {
  faAngular,
  faFigma,
  faGithub,
  faSlack,
  faStorybook
} from '@fortawesome/free-brands-svg-icons';
import {
  faAlignJustify as fasAlignJustify,
  faAlignLeft as fasAlignLeft,
  faAlignRight as fasAlignRight,
  faBold as fasBold,
  faGear as fasGear,
  faItalic as fasItalic,
  faMoonStars as fasMoonStars,
  faSunBright as fasSunBright,
  faUnderline as fasUnderline
} from '@fortawesome/pro-solid-svg-icons';
import '@sl-design-system/accordion/register.js';
import '@sl-design-system/avatar/register.js';
import '@sl-design-system/button/register.js';
import '@sl-design-system/button-bar/register.js';
import '@sl-design-system/badge/register.js';
import '@sl-design-system/breadcrumbs/register.js';
import '@sl-design-system/callout/register.js';
import '@sl-design-system/calendar/register.js';
import '@sl-design-system/card/register.js';
import '@sl-design-system/checkbox/register.js';
import '@sl-design-system/combobox/register.js';
import '@sl-design-system/date-field/register.js';
import '@sl-design-system/dialog/register.js';
import '@sl-design-system/drawer/register.js';
import '@sl-design-system/editor/register.js';
import '@sl-design-system/ellipsize-text/register.js';
import '@sl-design-system/emoji/register.js';
import '@sl-design-system/form/register.js';
import '@sl-design-system/format-date/register.js';
import '@sl-design-system/format-number/register.js';
import '@sl-design-system/grid/register.js';
import '@sl-design-system/icon/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/infotip/register.js';
import '@sl-design-system/inline-message/register.js';
import '@sl-design-system/link/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/menu/register.js';
import '@sl-design-system/message-dialog/register.js';
import '@sl-design-system/number-field/register.js';
import '@sl-design-system/paginator/register.js';
import '@sl-design-system/panel/register.js';
import '@sl-design-system/popover/register.js';
import '@sl-design-system/progress-bar/register.js';
import '@sl-design-system/radio-group/register.js';
import '@sl-design-system/scrollbar/register.js';
import '@sl-design-system/search-field/register.js';
import '@sl-design-system/segmented-control/register.js';
import '@sl-design-system/select/register.js';
import '@sl-design-system/skeleton/register.js';
import '@sl-design-system/spinner/register.js';
import '@sl-design-system/switch/register.js';
import '@sl-design-system/tabs/register.js';
import '@sl-design-system/tag/register.js';
import '@sl-design-system/text-area/register.js';
import '@sl-design-system/text-field/register.js';
import '@sl-design-system/time-field/register.js';
import '@sl-design-system/tree/register.js';
import '@sl-design-system/toggle-button/register.js';
import '@sl-design-system/toggle-group/register.js';
import '@sl-design-system/tool-bar/register.js';
import '@sl-design-system/tooltip/register.js';
import { setup } from '@sl-design-system/sl-ecosystem';
import {
  ArrayListDataSource,
  FetchListDataSource,
  FetchListDataSourceError
} from '@sl-design-system/data-source';
import { MessageDialog } from '@sl-design-system/message-dialog';
import { FlatTreeDataSource, NestedTreeDataSource } from '@sl-design-system/tree';
import { Code } from '@sl-design-system/doc-components/code/code.js';
import { Code as CodeBlock } from '@sl-design-system/doc-components/code-block/code-block.js';
import { CodeExample } from '@sl-design-system/doc-components/code-example/code-example.js';
import { ComponentAnatomy } from '@sl-design-system/doc-components/component-anatomy/component-anatomy.js';
import { ComponentAnatomyItem } from '@sl-design-system/doc-components/component-anatomy/component-anatomy-item.js';
import { CopyButton } from '@sl-design-system/doc-components/copy-button/copy-button.js';
import { Heading } from '@sl-design-system/doc-components/heading/heading.js';
import { InstallInfo } from '@sl-design-system/doc-components/install-info/install-info.js';
import { PageToc } from '@sl-design-system/doc-components/page-toc/page-toc.js';
import { Search } from '@sl-design-system/doc-components/search/search.js';
import { Sidebar } from '@sl-design-system/doc-components/sidebar/sidebar.js';
import { NavGroup } from '@sl-design-system/doc-components/site-nav/nav-group.js';
import { NavItem } from '@sl-design-system/doc-components/site-nav/nav-item.js';
import { SiteNav } from '@sl-design-system/doc-components/site-nav/site-nav.js';
import { TextStyle } from '@sl-design-system/doc-components/text-style/text-style.js';
import { ThemeSwitch } from '@sl-design-system/doc-components/theme-switch/theme-switch.js';
import { setUpApiReferenceOverview } from './api-reference-overview.js';
import { setUpComponentsOverview } from './components-overview.js';
import './skip-link.js';
import './toggle-badges.js';

// Register the theme's system icons (e.g. the infotip's `info` icon) and config.
setup();

// Icons used in the documentation templates
Icon.register(
  faBars,
  faChevronRight,
  faCode,
  faEllipsis,
  faFigma,
  faFileLines,
  faFolder,
  faFolderOpen,
  faGithub,
  faStorybook,
  faXmark
);

/**
 * Sets up the elements in `root` that get their configuration from data attributes, so pages can
 * show them without a script. Runs for the first page, and again for the content that
 * `<doc-site-nav>` swaps in when navigating to another page.
 */
function setUpContent(root) {
  setUpApiReferenceOverview(root);
  setUpComponentsOverview(root);

  // Lets a page show a message dialog without a script: `<sl-message-dialog data-config='{...}'>`.
  root.querySelectorAll('sl-message-dialog[data-config]').forEach(dialog => {
    dialog.config = JSON.parse(dialog.dataset.config);
  });

  // Lets a page give a tree its data without a script: `<sl-tree data-items='[...]'>`, where each
  // item is `{ id, label, level, expandable?, expanded?, selected? }`. Expandable items get a folder
  // icon, the others a file icon.
  root.querySelectorAll('sl-tree[data-items]').forEach(tree => {
    tree.dataSource = new FlatTreeDataSource(JSON.parse(tree.dataset.items), {
      getIcon: (item, expanded) =>
        item.expandable ? (expanded ? 'far-folder-open' : 'far-folder') : 'far-file-lines',
      getId: item => item.id,
      getLabel: item => item.label,
      getLevel: item => item.level,
      isExpandable: item => !!item.expandable,
      isExpanded: item => !!item.expanded,
      isSelected: item => !!item.selected
    });
  });
}

setUpContent(document);
document.addEventListener('doc-content-change', event => setUpContent(event.target));

// Icons used in the introduction pages (About, FAQ and Getting started)
Icon.register(
  faAngular,
  faArrowRight,
  faArrowUpRightFromSquare,
  faCube,
  faEnvelope,
  faGlobe,
  faLanguage,
  faServer,
  faScrewdriverWrench,
  faShapes,
  faSlack,
  faUniversalAccess
);

// Icons used in the code examples
Icon.register(
  faAlignLeft,
  faAlignJustify,
  faAlignRight,
  faArrowUpShortWide,
  faBook,
  faBold,
  faClipboard,
  faCopy,
  faFloppyDisk,
  faGear,
  faItalic,
  faList,
  faPen,
  faRectanglesMixed,
  faRocket,
  faRotateLeft,
  faRotateRight,
  faScissors,
  faTableCells,
  faTableRows,
  faTrash,
  faUnderline,
  fasAlignLeft,
  fasAlignJustify,
  fasAlignRight,
  fasBold,
  fasGear,
  fasItalic,
  fasMoonStars,
  fasSunBright,
  fasUnderline
);

customElements.define('doc-code', Code);
customElements.define('doc-code-block', CodeBlock);
customElements.define('doc-code-example', CodeExample);
customElements.define('doc-component-anatomy', ComponentAnatomy);
customElements.define('doc-component-anatomy-item', ComponentAnatomyItem);
customElements.define('doc-copy-button', CopyButton);
customElements.define('doc-heading', Heading);
customElements.define('doc-install-info', InstallInfo);
customElements.define('doc-nav-group', NavGroup);
customElements.define('doc-nav-item', NavItem);
customElements.define('doc-page-toc', PageToc);
customElements.define('doc-search', Search);
customElements.define('doc-sidebar', Sidebar);
customElements.define('doc-site-nav', SiteNav);
customElements.define('doc-text-style', TextStyle);
customElements.define('doc-theme-switch', ThemeSwitch);

// Lets example scripts in pages use `import { MessageDialog } from '@sl-design-system/message-dialog'`
// (and the data sources from '@sl-design-system/data-source' and '@sl-design-system/tree'),
// so the code shown is what users write. Browsers can't resolve bare package names, and the site
// only serves this one bundle, so the import map in base.njk maps the name to this file and the
// export below provides the class. Importing it from here also reuses the already registered
// element instead of loading a second copy. To support another package in page scripts, add both
// an export here and an entry in the import map.
export {
  ArrayListDataSource,
  FetchListDataSource,
  FetchListDataSourceError,
  FlatTreeDataSource,
  MessageDialog,
  NestedTreeDataSource
};
