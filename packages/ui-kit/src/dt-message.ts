/**
 * Element Plus `ElMessage` service wrapper (SPEC 0003 / ADR 0025).
 * Passthrough API; attaches `dt-message` for theme hooks.
 */
import { isVNode, type AppContext } from 'vue';
import { ElMessage, messageTypes } from 'element-plus';
import type {
  MessageHandler,
  MessageOptions,
  MessageParams,
  MessageParamsWithType,
} from 'element-plus';

const DT_MESSAGE_CLASS = 'dt-message';

function augment(params: MessageParams): MessageParams {
  if (
    params == null ||
    typeof params === 'string' ||
    isVNode(params) ||
    typeof params === 'function'
  ) {
    return {
      message: params as MessageOptions['message'],
      customClass: DT_MESSAGE_CLASS,
    };
  }
  const customClass = [DT_MESSAGE_CLASS, params.customClass]
    .filter(Boolean)
    .join(' ');
  return { ...params, customClass };
}

type MessageContext = AppContext | null | undefined;

function invoke(
  params?: MessageParams,
  context?: MessageContext,
): MessageHandler {
  return ElMessage(augment(params ?? {}), context ?? undefined);
}

const DtMessage = invoke as typeof ElMessage;

messageTypes.forEach((type) => {
  DtMessage[type] = (
    options: MessageParamsWithType = {},
    appContext?: MessageContext,
  ) => ElMessage[type](augment(options), appContext ?? undefined);
});

DtMessage.closeAll = ElMessage.closeAll;
DtMessage.closeAllByPlacement = ElMessage.closeAllByPlacement;

export { DtMessage };