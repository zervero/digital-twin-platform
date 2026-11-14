<script setup lang="ts">
import { computed, ref, watch } from 'vue';

import { useI18n } from '@dt/i18n';
import { DtAlert, DtButton, DtDialog, DtIcon } from '@dt/ui-kit';

const ACCEPT = '.xls,.xlsx';

import type { ImportDialogFeedback } from '../import-dialog-feedback.js';

const props = defineProps<{
  open: boolean;
  /** Resolved dialog title (module-specific or default). */
  title: string;
  submitting?: boolean;
  feedback?: ImportDialogFeedback | null;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [file: File];
  downloadTemplate: [];
}>();

const { t } = useI18n();
const selectedFile = ref<File | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);

const canImport = computed(() => selectedFile.value != null);

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      selectedFile.value = null;
      if (fileInputRef.value) fileInputRef.value.value = '';
    }
  },
);

function close() {
  emit('update:open', false);
}

function onPickClick() {
  fileInputRef.value?.click();
}

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  selectedFile.value = file;
}

function onDownloadTemplate() {
  emit('downloadTemplate');
}

function onConfirm() {
  const file = selectedFile.value;
  if (!file || props.submitting) return;
  emit('confirm', file);
}
</script>

<template>
  <DtDialog
    :open="open"
    :title="title"
    :close-label="t('documents.chrome.importDialogClose')"
    width="min(520px, calc(100vw - 48px))"
    @update:open="emit('update:open', $event)"
  >
    <DtAlert
      v-if="feedback"
      class="dt-list-import__feedback"
      :type="feedback.tone"
      :title="feedback.message"
      :closable="false"
      show-icon
    />

    <p class="dt-list-import__intro">
      <span>{{ t('documents.chrome.importDialogIntro') }}</span>
      <button
        type="button"
        class="dt-list-import__template-link"
        @click="onDownloadTemplate"
      >
        {{ t('documents.chrome.importDialogDownloadTemplate') }}
      </button>
    </p>

    <button
      type="button"
      class="dt-list-import__dropzone"
      :aria-label="t('documents.chrome.importUploadClick')"
      @click="onPickClick"
    >
      <span class="dt-list-import__dropzone-icon" aria-hidden="true">
        <DtIcon name="FileUp" size="lg" :stroke="1.5" />
      </span>
      <span class="dt-list-import__dropzone-action">
        {{ t('documents.chrome.importUploadClick') }}
      </span>
      <span
        v-if="selectedFile"
        class="dt-list-import__dropzone-file"
      >
        {{ selectedFile.name }}
      </span>
      <span class="dt-list-import__dropzone-hint">
        {{ t('documents.chrome.importSupportedExtensions') }}
      </span>
    </button>

    <input
      ref="fileInputRef"
      type="file"
      class="dt-list-import__file-input"
      :accept="ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="onFileChange"
    />

    <template #footer>
      <DtButton
        variant="primary"
        :disabled="!canImport || submitting"
        @click="onConfirm"
      >
        {{
          submitting
            ? t('documents.chrome.importSubmitting')
            : t('documents.chrome.importSubmit')
        }}
      </DtButton>
    </template>
  </DtDialog>
</template>

<style scoped>
.dt-list-import__feedback {
  margin: 0 0 var(--dt-space-md, 12px);
}

.dt-list-import__intro {
  margin: 0 0 var(--dt-space-md, 12px);
  font-size: var(--dt-text-sm, 12px);
  line-height: 1.6;
  color: var(--dt-text-secondary);
}

.dt-list-import__template-link {
  padding: 0;
  margin: 0;
  border: none;
  background: none;
  font: inherit;
  color: var(--dt-color-primary, #c41e3a);
  cursor: pointer;
  text-decoration: none;
}

.dt-list-import__template-link:hover {
  text-decoration: underline;
}

.dt-list-import__dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--dt-space-xs, 4px);
  width: 100%;
  padding: var(--dt-space-xl, 24px) var(--dt-space-lg, 16px);
  border: 1px dashed var(--dt-border-subtle);
  border-radius: var(--dt-radius-sm);
  background: var(--dt-bg-surface-muted, var(--dt-bg-surface));
  cursor: pointer;
  text-align: center;
}

.dt-list-import__dropzone:hover {
  border-color: var(--dt-color-primary-muted, var(--dt-border-strong));
  background: var(--dt-bg-surface-hover);
}

.dt-list-import__dropzone-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: var(--dt-space-xs, 4px);
  border-radius: 50%;
  color: var(--dt-color-primary, #c41e3a);
  background: color-mix(
    in srgb,
    var(--dt-color-primary, #c41e3a) 12%,
    transparent
  );
}

.dt-list-import__dropzone-action {
  font-size: var(--dt-text-sm, 12px);
  font-weight: var(--dt-weight-medium, 500);
  color: var(--dt-color-primary, #c41e3a);
}

.dt-list-import__dropzone-file {
  font-size: var(--dt-text-sm, 12px);
  color: var(--dt-text-primary);
  word-break: break-all;
}

.dt-list-import__dropzone-hint {
  font-size: var(--dt-text-xs, 11px);
  color: var(--dt-text-muted);
}

.dt-list-import__file-input {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}
</style>
