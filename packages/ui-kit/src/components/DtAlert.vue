<script setup lang="ts">
/**
 * Element Plus `ElAlert` wrapper (SPEC 0003 / ADR 0025).
 * Passthrough props, events, and slots — themed via `element-bridge.css`.
 */
import { useAttrs } from 'vue';
import { ElAlert, alertEmits, alertProps } from 'element-plus';

defineOptions({
  name: 'DtAlert',
  inheritAttrs: false,
});

const props = defineProps(alertProps);
const emit = defineEmits(alertEmits);
const attrs = useAttrs();
</script>

<template>
  <ElAlert
    v-bind="{ ...props, ...attrs }"
    class="dt-alert"
    @close="emit('close', $event)"
  >
    <slot />
    <template v-if="$slots.title" #title>
      <slot name="title" />
    </template>
    <template v-if="$slots.icon" #icon>
      <slot name="icon" />
    </template>
  </ElAlert>
</template>

<style scoped>
.dt-alert {
  width: 100%;
}

/* Match DtStatusBadge semantic fills in dark/light (SPEC 0003). */
.dt-alert.el-alert--success.is-light {
  border: 1px solid var(--dt-status-online-border);
}
.dt-alert.el-alert--warning.is-light {
  border: 1px solid var(--dt-status-warning-border);
}
.dt-alert.el-alert--error.is-light,
.dt-alert.el-alert--danger.is-light {
  border: 1px solid var(--dt-status-alarm-border);
}
.dt-alert.el-alert--info.is-light {
  border: 1px solid var(--dt-border-subtle);
}
.dt-alert.el-alert--primary.is-light {
  border: 1px solid color-mix(in srgb, var(--dt-accent-primary) 35%, transparent);
}
</style>