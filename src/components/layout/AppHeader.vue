<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { triggerRefresh } from '@/composables/useRefresh'

const route = useRoute()

const pageTitle = computed(() => (route.meta.title as string) ?? '')

const today = computed(() => {
  const date = new Date()
  const weekMap = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return `${date.getMonth() + 1}月${date.getDate()}日 ${weekMap[date.getDay()]}`
})
</script>

<template>
  <header class="topbar">
    <div class="breadcrumb">
      <span class="breadcrumb__root">智能人事</span>
      <span class="breadcrumb__slash">/</span>
      <span class="breadcrumb__current">{{ pageTitle }}</span>
    </div>

    <div class="topbar__right">
      <span class="topbar__date">{{ today }}</span>

      <button class="refresh" type="button" aria-label="刷新数据" @click="triggerRefresh">
        <AppIcon name="refresh" :size="18" />
      </button>
    </div>
  </header>
</template>

<style scoped lang="scss">
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: $header-height;
  padding: 0 28px;
  border-bottom: 1px solid $border;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;

  &__root {
    color: $text-400;
  }

  &__slash {
    color: $text-300;
  }

  &__current {
    color: $text-700;
    font-weight: 500;
  }
}

.topbar__right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.topbar__date {
  color: $text-500;
  font-size: 12.5px;
  white-space: nowrap;
}

.refresh {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 1px solid $border;
  border-radius: 10px;
  background: $bg-card;
  color: $text-500;
  transition: all 0.2s ease;

  &:hover {
    border-color: $green-200;
    color: $green-700;
  }
}

.refresh:active svg {
  transform: rotate(180deg);
  transition: transform 0.3s ease;
}

@media (max-width: 960px) {
  .topbar {
    padding: 0 18px;
  }

  .topbar__date {
    display: none;
  }
}
</style>
