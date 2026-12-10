<script setup lang="ts">
import { computed } from 'vue'
import { statusMap } from '../data'

const props = defineProps<{ archived: boolean }>()

const status = computed(() => (props.archived ? statusMap.archived : statusMap.active))
</script>

<template>
  <span class="status-badge" :class="status.className">
    <i class="status-badge__dot"></i>
    {{ status.label }}
  </span>
</template>

<style scoped lang="scss">
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;

  &__dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }

  &.status--active {
    background: $green-100;
    color: $green-700;
  }

  &.status--resigned {
    background: #f0f2f0;
    color: $text-400;
  }
}
</style>
