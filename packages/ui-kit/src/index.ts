/**
 * @dt/ui-kit
 *
 * Presentational components only. No API calls. No Three.js dependency. No
 * business logic. If a component starts to make decisions about data, move
 * the decision up to the consumer.
 *
 * Design tokens live in a separate stylesheet. Import it once at the
 * application entry point so CSS variables are available before any
 * component renders:
 *
 *     import '@dt/ui-kit/styles';
 *     import '@dt/ui-kit/element-styles'; // Element component CSS (SPEC 0003)
 *
 * Element Plus–backed controls (ADR 0025 / SPEC 0003) are exported as
 * `Dt*` wrappers; prefer those over raw `el-*` in app code.
 */

export { DtMessage } from './dt-message.js';
export { default as DtAlert } from './components/DtAlert.vue';
export { default as DtButton } from './components/DtButton.vue';
export { default as DtCheckbox } from './components/DtCheckbox.vue';
export { default as DtPanel } from './components/DtPanel.vue';
export { default as DtStatusBadge } from './components/DtStatusBadge.vue';
export { default as DtToolbar } from './components/DtToolbar.vue';
export { default as DtEmptyState } from './components/DtEmptyState.vue';
export { default as DtIcon } from './components/DtIcon.vue';
export { default as DtSegmentedControl } from './components/DtSegmentedControl.vue';
export { default as DtTabs } from './components/DtTabs.vue';
export { default as DtSideNav } from './components/DtSideNav.vue';
export { default as DtStatCard } from './components/DtStatCard.vue';
export { default as DtTree } from './components/DtTree.vue';
export { default as DtAppCard } from './components/DtAppCard.vue';
export { default as DtToolStrip } from './components/DtToolStrip.vue';
export { default as DtDialog } from './components/DtDialog.vue';
export { default as DtTextField } from './components/DtTextField.vue';
export { default as DtSelect } from './components/DtSelect.vue';
export { default as DtDatePicker } from './components/DtDatePicker.vue';
export { default as DtDateRangePicker } from './components/DtDateRangePicker.vue';
export type { DtDateRangeKind } from './components/DtDateRangePicker.vue';
export { default as DtConfigProvider } from './components/DtConfigProvider.vue';
export {
  applyDayjsLocale,
  elementLocaleOf,
  type DtUiLocale,
} from './i18n/element-locale.js';
export type { DatePickerInstance } from 'element-plus';
export type {
  MessageHandler,
  MessageOptions,
  MessageParams,
  MessagePlacement,
  MessageType,
} from 'element-plus';
