import { faGithub, faSlack, faStorybook  } from '@fortawesome/free-brands-svg-icons';
// eslint-disable-next-line import/order
import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
// The polyfills check for support themselves, and have to load before the components
import 'invokers-polyfill';
// eslint-disable-next-line import/order
import 'dialog-closedby-polyfill';
// eslint-disable-next-line import/order
import '@af-utils/scrollend-polyfill';
import {
  faArrowDownWideShort,
  faArrowTurnLeftDown,
  faArrowUpFromBracket,
  faArrowUpRightFromSquare,
  faBug,
  faCode,
  faCopy,
  faEyeSlash,
  faFileEdit,
  faFileLines,
  faFloppyDisk,
  faFolder,
  faFolderOpen,
  faFont,
  faGear,
  faHeart,
  faMessagesQuestion,
  faPaste,
  faPen,
  faPenToSquare,
  faPencilRuler,
  faPuzzlePieceSimple,
  faScissors,
  faTrash,
  faTruckFast,
  faXmark,
  faBadgeCheck as farBadgeCheck,
  faBellExclamation as farBellExclamation,
  faBold as farBold,
  faCalendarDay as farCalendarDay,
  faCalendarDays as farCalendarDays,
  faCalendarWeek as farCalendarWeek,
  faGear as farGear,
  faGrid as farGrid,
  faItalic as farItalic,
  faListUl as farListUl,
  faUnderline as farUnderline
} from '@fortawesome/pro-regular-svg-icons';
import {
  faEnvelope,
  faHandBackPointUp,
  faSchool,
  faScreenUsers,
  faSparkles,
  faBadgeCheck as fasBadgeCheck,
  faBellExclamation as fasBellExclamation,
  faBold as fasBold,
  faCalendarDay as fasCalendarDay,
  faCalendarDays as fasCalendarDays,
  faCalendarWeek as fasCalendarWeek,
  faGear as fasGear,
  faGrid as fasGrid,
  faHeart as fasHeart,
  faItalic as fasItalic,
  faListUl as fasListUl,
  faOctagonXmark as fasOctagonXmark,
  faUnderline as fasUnderline
} from '@fortawesome/pro-solid-svg-icons';
import '@lit-labs/virtualizer/virtualize.js';
import '@sl-design-system/accordion/register.js';
import '@sl-design-system/announcer/register.js';
import '@sl-design-system/avatar/register.js';
import '@sl-design-system/badge/register.js';
import '@sl-design-system/breadcrumbs/register.js';
import '@sl-design-system/button/register.js';
import '@sl-design-system/button-bar/register.js';
import '@sl-design-system/calendar/register.js';
import '@sl-design-system/callout/register.js';
import '@sl-design-system/card/register.js';
import '@sl-design-system/checkbox/register.js';
import '@sl-design-system/combobox/register.js';
import { ArrayListDataSource, FetchListDataSource, FetchListDataSourceError } from '@sl-design-system/data-source';
import '@sl-design-system/date-field/register.js';
import '@sl-design-system/dialog/register.js';
import '@sl-design-system/drawer/register.js';
import '@sl-design-system/editor/register.js';
import '@sl-design-system/form/register.js';
import '@sl-design-system/format-date/register.js';
import '@sl-design-system/format-number/register.js';
import '@sl-design-system/grid/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/infotip/register.js';
import '@sl-design-system/inline-message/register.js';
import '@sl-design-system/link/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/menu/register.js';
import { MessageDialog } from '@sl-design-system/message-dialog';
import '@sl-design-system/message-dialog/register.js';
import '@sl-design-system/number-field/register.js';
import '@sl-design-system/paginator/register.js';
import '@sl-design-system/panel/register.js';
import '@sl-design-system/popover/register.js';
import '@sl-design-system/progress-bar/register.js';
import '@sl-design-system/radio-group/register.js';
import '@sl-design-system/relative-time/register.js';
import { setup } from '@sl-design-system/sanoma-learning';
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
import '@sl-design-system/toggle-button/register.js';
import '@sl-design-system/toggle-group/register.js';
import '@sl-design-system/tool-bar/register.js';
import '@sl-design-system/tooltip/register.js';
import { FlatTreeDataSource } from '@sl-design-system/tree';
import '@sl-design-system/tree/register.js';

setup();

Icon.register(
  faArrowDownWideShort,
  faArrowTurnLeftDown,
  faArrowUpFromBracket,
  faArrowUpRightFromSquare,
  faBug,
  faCode,
  faCopy,
  faEnvelope,
  faEyeSlash,
  faFileEdit,
  faFileLines,
  faFloppyDisk,
  faFolder,
  faFolderOpen,
  faFont,
  faGear,
  faGithub,
  faHandBackPointUp,
  faHeart,
  faMessagesQuestion,
  faPaste,
  faPen,
  faPenToSquare,
  faPencilRuler,
  faPuzzlePieceSimple,
  faSchool,
  faScissors,
  faScreenUsers,
  faSlack,
  faSparkles,
  faStorybook,
  faTrash,
  faTruckFast,
  faXmark,
  farBadgeCheck,
  farBellExclamation,
  farBold,
  farCalendarDay,
  farCalendarDays,
  farCalendarWeek,
  farGear,
  farGrid,
  farItalic,
  farListUl,
  farUnderline,
  fasBadgeCheck,
  fasBellExclamation,
  fasBold,
  fasCalendarDay,
  fasCalendarDays,
  fasCalendarWeek,
  fasGear,
  fasGrid,
  fasHeart,
  fasItalic,
  fasListUl,
  fasOctagonXmark,
  fasUnderline,
);

declare global {
  interface Window {
    ArrayListDataSource: typeof ArrayListDataSource;
    MessageDialog: typeof MessageDialog;
    FetchListDataSourceError: typeof FetchListDataSourceError;
    FetchListDataSource: typeof FetchListDataSource;
    FlatTreeDataSource: typeof FlatTreeDataSource;
  }
}

// This is a hack so we can access the ArrayListDataSource, MessageDialog, FlatTreeDataSource and FetchListDataSource class from markdown files
window.ArrayListDataSource = ArrayListDataSource;
window.MessageDialog = MessageDialog;
window.FetchListDataSourceError = FetchListDataSourceError;
window.FetchListDataSource = FetchListDataSource;
window.FlatTreeDataSource = FlatTreeDataSource;
