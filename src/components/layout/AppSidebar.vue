<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'

const route = useRoute()

const navGroups = [
  {
    title: '数据报表',
    items: [{ label: '报表看板', path: '/dashboard', icon: 'chart' }],
  },
  {
    title: '组织管理',
    items: [
      { label: '员工管理', path: '/employees', icon: 'users' },
      { label: '角色管理', path: '/roles', icon: 'shield' },
      { label: '部门管理', path: '/departments', icon: 'building' },
    ],
  },
  {
    title: '日常事务',
    items: [
      { label: '薪资管理', path: '/salary', icon: 'wallet' },
      { label: '考勤管理', path: '/attendance', icon: 'clock' },
    ],
  },
]

const isActive = (path: string) => route.path === path
</script>

<template>
  <aside class="sidebar">
    <div class="brand">
      <div class="brand__mark">ZL</div>
      <div class="brand__text">
        <strong>智联人事</strong>
        <span>ZHI LIAN HR SYSTEM</span>
      </div>
    </div>

    <nav class="nav">
      <div v-for="group in navGroups" :key="group.title" class="nav__group">
        <p class="nav__title">{{ group.title }}</p>
        <ul class="nav__list">
          <li v-for="item in group.items" :key="item.path">
            <RouterLink :to="item.path" class="nav__link" :class="{ 'is-active': isActive(item.path) }">
              <span class="nav__icon">
                <AppIcon :name="item.icon" :size="17" />
              </span>
              <span class="nav__label">{{ item.label }}</span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </nav>

  </aside>
</template>

<style scoped lang="scss">
.sidebar {
  display: flex;
  flex-direction: column;
  width: $sidebar-width;
  height: 100vh;
  padding: 22px 14px 16px;
  border-right: 1px solid $border;
  background: $bg-sidebar;
}

.brand {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 2px 8px 20px;

  &__mark {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: linear-gradient(145deg, $green-500 0%, $green-800 100%);
    color: #fff;
    font-family: $font-serif;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: -0.5px;
    box-shadow: 0 6px 14px -8px rgba(21, 63, 52, 0.9);
  }

  &__text {
    display: flex;
    flex-direction: column;
    gap: 2px;

    strong {
      color: $text-900;
      font-family: $font-serif;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: 1.5px;
    }

    span {
      color: $text-400;
      font-size: 8px;
      font-weight: 500;
      letter-spacing: 0.9px;
    }
  }
}

.nav {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 2px;
}

.nav__group + .nav__group {
  margin-top: 20px;
}

.nav__title {
  padding: 0 12px;
  margin-bottom: 8px;
  color: $text-300;
  font-size: 11px;
  letter-spacing: 1.5px;
}

.nav__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav__link {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 42px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: 11px;
  color: $text-500;
  font-size: 13.5px;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    background: rgba(31, 92, 73, 0.05);
    color: $green-800;
  }

  &.is-active {
    border-color: $border;
    background: $bg-card;
    color: $green-900;
    font-weight: 500;
    box-shadow: $shadow-float;

    .nav__icon {
      background: $green-100;
      color: $green-700;
    }
  }
}

.nav__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 27px;
  height: 27px;
  border-radius: 8px;
  color: $text-400;
  transition: all 0.2s ease;
}

.nav__label {
  letter-spacing: 0.3px;
}
</style>
