import { beforeEach, describe, expect, it, vi } from 'vitest';

const { elMessageFn, handler } = vi.hoisted(() => {
  const close = vi.fn();
  const h = { close };
  const fn = vi.fn(() => h);
  Object.assign(fn, {
    primary: vi.fn(() => h),
    success: vi.fn(() => h),
    warning: vi.fn(() => h),
    info: vi.fn(() => h),
    error: vi.fn(() => h),
    closeAll: vi.fn(),
    closeAllByPlacement: vi.fn(),
  });
  return { elMessageFn: fn, handler: h };
});

vi.mock('element-plus', () => ({
  ElMessage: elMessageFn,
  messageTypes: ['primary', 'success', 'warning', 'info', 'error'],
}));

import { ElMessage } from 'element-plus';

import { DtMessage } from '../dt-message.js';

describe('DtMessage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('forwards options with dt-message customClass', () => {
    DtMessage({ message: 'Saved', type: 'success' });
    expect(elMessageFn).toHaveBeenCalledWith(
      { message: 'Saved', type: 'success', customClass: 'dt-message' },
      undefined,
    );
  });

  it('merges customClass on object options', () => {
    DtMessage({ message: 'Hi', customClass: 'extra' });
    expect(elMessageFn).toHaveBeenCalledWith(
      { message: 'Hi', customClass: 'dt-message extra' },
      undefined,
    );
  });

  it('wraps string shorthand on typed helpers', () => {
    DtMessage.success('Done');
    expect(ElMessage.success).toHaveBeenCalledWith(
      { message: 'Done', customClass: 'dt-message' },
      undefined,
    );
  });

  it('delegates closeAll to ElMessage', () => {
    DtMessage.closeAll('warning');
    expect(ElMessage.closeAll).toHaveBeenCalledWith('warning');
  });
});