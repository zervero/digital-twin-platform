<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { useI18n } from '@dt/i18n';
import {
  DtButton,
  DtCheckbox,
  DtDialog,
  DtIcon,
  DtTextField,
} from '@dt/ui-kit';

import {
  cloneSettingsRows,
  type ColumnAlign,
  type ColumnFixed,
  type ListGridColumnSettingsRow,
} from '../list-grid-column-settings.js';

const props = defineProps<{
  open: boolean;
  rows: ListGridColumnSettingsRow[];
  /** Initial values for restore-default (draft only until confirm). */
  defaultRows: ListGridColumnSettingsRow[];
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [rows: ListGridColumnSettingsRow[]];
}>();

const { t } = useI18n();
const draft = ref<ListGridColumnSettingsRow[]>([]);
const dragIndex = ref<number | null>(null);

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      draft.value = cloneSettingsRows(props.rows);
    }
  },
);

const allVisible = computed({
  get() {
    return draft.value.length > 0 && draft.value.every((row) => row.visible);
  },
  set(checked: boolean) {
    draft.value = draft.value.map((row) => ({ ...row, visible: checked }));
  },
});

const indeterminate = computed(
  () =>
    draft.value.some((row) => row.visible) &&
    draft.value.some((row) => !row.visible),
);

function close() {
  emit('update:open', false);
}

function onReset() {
  draft.value = cloneSettingsRows(props.defaultRows);
}

function onConfirm() {
  emit('confirm', cloneSettingsRows(draft.value));
  close();
}

function setFixed(row: ListGridColumnSettingsRow, fixed: ColumnFixed) {
  row.fixed = row.fixed === fixed ? '' : fixed;
}

function setAlign(row: ListGridColumnSettingsRow, align: ColumnAlign) {
  row.align = align;
}

function onWidthInput(row: ListGridColumnSettingsRow, value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    row.width = null;
    return;
  }
  const n = Number.parseInt(trimmed, 10);
  row.width = Number.isFinite(n) && n > 0 ? n : null;
}

function widthModel(row: ListGridColumnSettingsRow): string {
  return row.width != null ? String(row.width) : '';
}

function onDragStart(index: number) {
  dragIndex.value = index;
}

function onDragOver(event: DragEvent, index: number) {
  event.preventDefault();
  const from = dragIndex.value;
  if (from == null || from === index) return;
  const next = [...draft.value];
  const [moved] = next.splice(from, 1);
  if (!moved) return;
  next.splice(index, 0, moved);
  draft.value = next;
  dragIndex.value = index;
}

function onDragEnd() {
  dragIndex.value = null;
}
</script>

<template>
  <DtDialog
    :open="open"
    :title="t('documents.chrome.columnSettingsTitle')"
    :close-label="t('documents.chrome.columnSettingsClose')"
    width="min(960px, calc(100vw - 48px))"
    @update:open="emit('update:open', $event)"
  >
    <div class="dt-list-col-settings__table-wrap">
      <table class="dt-list-col-settings__table">
        <thead>
          <tr>
            <th class="dt-list-col-settings__th dt-list-col-settings__th--check">
              <DtCheckbox
                v-model="allVisible"
                :indeterminate="indeterminate"
                class="dt-list-col-settings__visible-all"
              >
                {{ t('documents.chrome.columnSettingsColVisible') }}
              </DtCheckbox>
            </th>
            <th class="dt-list-col-settings__th">
              {{ t('documents.chrome.columnSettingsColTitle') }}
            </th>
            <th class="dt-list-col-settings__th dt-list-col-settings__th--width">
              {{ t('documents.chrome.columnSettingsColWidth') }}
            </th>
            <th class="dt-list-col-settings__th dt-list-col-settings__th--fixed">
              {{ t('documents.chrome.columnSettingsColFixed') }}
            </th>
            <th class="dt-list-col-settings__th dt-list-col-settings__th--align">
              {{ t('documents.chrome.columnSettingsColAlign') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, index) in draft"
            :key="row.field"
            class="dt-list-col-settings__row"
            :class="{ 'dt-list-col-settings__row--dragging': dragIndex === index }"
            draggable="true"
            @dragstart="onDragStart(index)"
            @dragover="onDragOver($event, index)"
            @dragend="onDragEnd"
          >
            <td class="dt-list-col-settings__td dt-list-col-settings__td--check">
              <DtCheckbox v-model="row.visible" />
            </td>
            <td class="dt-list-col-settings__td">
              <div class="dt-list-col-settings__title-cell">
                <button
                  type="button"
                  class="dt-list-col-settings__drag"
                  :title="t('documents.chrome.columnSettingsDrag')"
                  :aria-label="t('documents.chrome.columnSettingsDrag')"
                  tabindex="-1"
                >
                  <DtIcon name="GripVertical" size="sm" />
                </button>
                <span class="dt-list-col-settings__title">{{ row.title }}</span>
              </div>
            </td>
            <td class="dt-list-col-settings__td dt-list-col-settings__td--width">
              <DtTextField
                size="small"
                type="number"
                inputmode="numeric"
                class="dt-list-col-settings__width"
                :model-value="widthModel(row)"
                :placeholder="
                  t('documents.chrome.columnSettingsWidthPlaceholder')
                "
                @update:model-value="
                  onWidthInput(row, String($event ?? ''))
                "
              />
            </td>
            <td class="dt-list-col-settings__td dt-list-col-settings__td--fixed">
              <div
                class="dt-list-col-settings__icon-group"
                role="group"
                :aria-label="t('documents.chrome.columnSettingsColFixed')"
              >
                <button
                  type="button"
                  class="dt-list-col-settings__icon-btn"
                  :class="{
                    'dt-list-col-settings__icon-btn--active':
                      row.fixed === 'left',
                  }"
                  :title="t('documents.chrome.columnSettingsFixedLeft')"
                  @click="setFixed(row, 'left')"
                >
                  <DtIcon name="PanelLeft" size="sm" :stroke="1.75" />
                </button>
                <button
                  type="button"
                  class="dt-list-col-settings__icon-btn"
                  :class="{
                    'dt-list-col-settings__icon-btn--active':
                      row.fixed === 'right',
                  }"
                  :title="t('documents.chrome.columnSettingsFixedRight')"
                  @click="setFixed(row, 'right')"
                >
                  <DtIcon name="PanelRight" size="sm" :stroke="1.75" />
                </button>
              </div>
            </td>
            <td class="dt-list-col-settings__td dt-list-col-settings__td--align">
              <div
                class="dt-list-col-settings__icon-group"
                role="group"
                :aria-label="t('documents.chrome.columnSettingsColAlign')"
              >
                <button
                  type="button"
                  class="dt-list-col-settings__icon-btn"
                  :class="{
                    'dt-list-col-settings__icon-btn--active':
                      row.align === 'left',
                  }"
                  :title="t('documents.chrome.columnSettingsAlignLeft')"
                  @click="setAlign(row, 'left')"
                >
                  <DtIcon name="AlignLeft" size="sm" />
                </button>
                <button
                  type="button"
                  class="dt-list-col-settings__icon-btn"
                  :class="{
                    'dt-list-col-settings__icon-btn--active':
                      row.align === 'center',
                  }"
                  :title="t('documents.chrome.columnSettingsAlignCenter')"
                  @click="setAlign(row, 'center')"
                >
                  <DtIcon name="AlignCenter" size="sm" />
                </button>
                <button
                  type="button"
                  class="dt-list-col-settings__icon-btn"
                  :class="{
                    'dt-list-col-settings__icon-btn--active':
                      row.align === 'right',
                  }"
                  :title="t('documents.chrome.columnSettingsAlignRight')"
                  @click="setAlign(row, 'right')"
                >
                  <DtIcon name="AlignRight" size="sm" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <template #footer>
      <DtButton variant="ghost" @click="onReset">
        {{ t('documents.chrome.columnSettingsRestore') }}
      </DtButton>
      <DtButton @click="close">
        {{ t('documents.chrome.columnSettingsCancel') }}
      </DtButton>
      <DtButton variant="primary" @click="onConfirm">
        {{ t('documents.chrome.columnSettingsConfirm') }}
      </DtButton>
    </template>
  </DtDialog>
</template>

<style scoped>
.dt-list-col-settings__table-wrap {
  max-height: min(60vh, 480px);
  overflow: auto;
  border: 1px solid var(--dt-border-subtle);
  border-radius: var(--dt-radius-sm);
  isolation: isolate;
}

.dt-list-col-settings__table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--dt-text-sm, 12px);
}

.dt-list-col-settings__th {
  position: sticky;
  top: 0;
  /* Above body row checkboxes (Element Plus input uses z-index: 1). */
  z-index: 4;
  padding: 8px 10px;
  text-align: left;
  font-weight: var(--dt-weight-medium, 500);
  color: var(--dt-text-secondary);
  background: var(--dt-bg-surface);
  border-bottom: 1px solid var(--dt-border-subtle);
}

.dt-list-col-settings__th--check {
  width: 1%;
  min-width: 96px;
  white-space: nowrap;
  text-align: left;
}

.dt-list-col-settings__visible-all {
  font-weight: var(--dt-weight-medium, 500);
  color: var(--dt-text-secondary);
}

.dt-list-col-settings__th--width {
  width: 120px;
}

.dt-list-col-settings__th--fixed,
.dt-list-col-settings__th--align {
  width: 108px;
  text-align: center;
}

.dt-list-col-settings__row:hover {
  background: var(--dt-bg-surface-hover);
}

.dt-list-col-settings__row--dragging {
  opacity: 0.65;
}

.dt-list-col-settings__td {
  position: relative;
  z-index: 0;
  padding: 6px 10px;
  border-bottom: 1px solid var(--dt-border-subtle);
  vertical-align: middle;
}

.dt-list-col-settings__td--check {
  width: 44px;
  text-align: center;
}

.dt-list-col-settings__td--check :deep(.el-checkbox__input) {
  z-index: auto;
}

.dt-list-col-settings__td--fixed,
.dt-list-col-settings__td--align {
  text-align: center;
}

.dt-list-col-settings__title-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.dt-list-col-settings__drag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: var(--dt-radius-sm);
  background: transparent;
  color: var(--dt-text-muted);
  cursor: grab;
}

.dt-list-col-settings__drag:active {
  cursor: grabbing;
}

.dt-list-col-settings__title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dt-list-col-settings__width :deep(.el-input__wrapper) {
  min-height: 28px;
}

.dt-list-col-settings__icon-group {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dt-radius-sm);
  background: var(--dt-bg-base);
}

.dt-list-col-settings__icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--dt-radius-sm);
  background: transparent;
  color: var(--dt-text-secondary);
  cursor: pointer;
  transition:
    background-color var(--dt-duration-fast, 150ms) ease,
    color var(--dt-duration-fast, 150ms) ease;
}

.dt-list-col-settings__icon-btn:hover {
  color: var(--dt-accent-primary);
  background: var(--dt-bg-surface-hover);
}

.dt-list-col-settings__icon-btn--active {
  color: var(--el-color-white, #fff);
  background: var(--el-color-primary, var(--dt-accent-primary));
}

.dt-list-col-settings__icon-btn--active:hover {
  color: var(--el-color-white, #fff);
  background: var(--el-color-primary-light-3, var(--dt-accent-primary-hover));
}
</style>
