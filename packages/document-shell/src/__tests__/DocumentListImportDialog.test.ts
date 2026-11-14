import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { defineComponent, h } from 'vue';

import DocumentListImportDialog from '../components/DocumentListImportDialog.vue';
import { installDocumentShell } from '../install.js';

const DtDialogStub = defineComponent({
  name: 'DtDialog',
  props: {
    open: Boolean,
    title: String,
  },
  emits: ['update:open'],
  setup(_props, { slots, emit }) {
    return () =>
      h('div', { class: 'dt-dialog-stub', 'data-open': String(_props.open) }, [
        h('h2', _props.title),
        slots.default?.(),
        slots.footer?.(),
        h(
          'button',
          {
            type: 'button',
            onClick: () => emit('update:open', false),
          },
          'close',
        ),
      ]);
  },
});

describe('DocumentListImportDialog', () => {
  it('disables import until a file is selected', async () => {
    const app = defineComponent({
      components: { DocumentListImportDialog },
      setup() {
        return () =>
          h(DocumentListImportDialog, {
            open: true,
            title: 'Import demo',
          });
      },
    });

    const wrapper = mount(app, {
      global: {
        stubs: {
          DtDialog: DtDialogStub,
          DtButton: defineComponent({
            props: ['disabled', 'variant'],
            setup(props, { slots }) {
              return () =>
                h(
                  'button',
                  {
                    type: 'button',
                    disabled: props.disabled,
                    'data-variant': props.variant,
                  },
                  slots.default?.(),
                );
            },
          }),
          DtIcon: true,
        },
        plugins: [
          createPinia(),
          {
            install(appInstance) {
              installDocumentShell(appInstance);
            },
          },
        ],
      },
    });

    const importBtn = wrapper.find('button[data-variant="primary"]');
    expect(importBtn.attributes('disabled')).toBeDefined();

    const fileInput = wrapper.find('input[type="file"]');
    const file = new File(['x'], 'rows.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    Object.defineProperty(fileInput.element, 'files', {
      value: [file],
    });
    await fileInput.trigger('change');

    expect(importBtn.attributes('disabled')).toBeUndefined();
  });
});
