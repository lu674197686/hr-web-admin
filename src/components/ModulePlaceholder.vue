<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'

withDefaults(
  defineProps<{
    title: string
    eyebrow: string
    description: string
    icon?: string
  }>(),
  { icon: 'spark' },
)
</script>

<template>
  <div class="module-page">
    <header class="page-head">
      <p class="eyebrow">{{ eyebrow }}</p>
      <h1 class="page-title">{{ title }}</h1>
      <p class="page-desc">{{ description }}</p>
    </header>

    <div class="empty-card">
      <div class="empty-card__icon">
        <AppIcon :name="icon" :size="26" />
      </div>
      <h2>模块建设中</h2>
      <p>页面框架与路由已就绪，功能模块将在后续版本中完善。</p>
      <RouterLink to="/dashboard" class="empty-card__link">
        前往报表看板
        <AppIcon name="chart" :size="14" />
      </RouterLink>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page-head {
  padding: 10px 2px 22px;
}

.eyebrow {
  margin-bottom: 10px;
  color: $green-500;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.2em;
}

.page-title {
  color: $text-900;
  font-family: $font-serif;
  font-size: 32px;
  font-weight: 600;
  letter-spacing: 2px;
  line-height: 1.2;
}

.page-desc {
  margin-top: 8px;
  color: $text-500;
  font-size: 12.5px;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 420px;
  padding: 40px 24px;
  border: 1px solid $border;
  border-radius: $radius-xl;
  background: $bg-card;
  box-shadow: $shadow-card;
  text-align: center;

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 60px;
    height: 60px;
    border-radius: 18px;
    background: $green-50;
    color: $green-600;
  }

  h2 {
    margin-top: 18px;
    color: $text-900;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.5px;
  }

  p {
    max-width: 320px;
    margin-top: 8px;
    color: $text-400;
    font-size: 12.5px;
    line-height: 1.7;
  }

  &__link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 20px;
    padding: 9px 16px;
    border: 1px solid $green-200;
    border-radius: 9px;
    color: $green-700;
    font-size: 12.5px;
    transition: all 0.2s ease;

    &:hover {
      background: $green-50;
    }
  }
}
</style>
