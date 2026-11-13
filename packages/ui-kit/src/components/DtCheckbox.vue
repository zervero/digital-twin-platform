<script setup lang="ts">
/**
 * Element Plus `ElCheckbox` wrapper (SPEC 0003).
 */
import { useAttrs } from 'vue';
import { ElCheckbox, checkboxProps } from 'element-plus';

defineOptions({
  name: 'DtCheckbox',
  inheritAttrs: false,
});

const props = defineProps(checkboxProps);
const attrs = useAttrs();
</script>

<template>
  <ElCheckbox v-bind="{ ...props, ...attrs }" class="dt-checkbox">
    <slot />
  </ElCheckbox>
</template>
