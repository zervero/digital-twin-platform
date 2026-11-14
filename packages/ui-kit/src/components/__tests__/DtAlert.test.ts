import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import DtAlert from '../DtAlert.vue';

describe('DtAlert', () => {
  it('renders title and applies dt-alert class', () => {
    const wrapper = mount(DtAlert, {
      props: {
        title: 'Import finished',
        type: 'success',
        closable: false,
        showIcon: true,
      },
    });
    expect(wrapper.find('.dt-alert').exists()).toBe(true);
    expect(wrapper.text()).toContain('Import finished');
  });

  it('forwards description slot content', () => {
    const wrapper = mount(DtAlert, {
      props: { title: 'Heads up', type: 'warning' },
      slots: { default: 'More detail here' },
    });
    expect(wrapper.text()).toContain('More detail here');
  });
});