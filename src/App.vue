<script setup lang="ts">
import { RouterView } from 'vue-router'
import { ElAlert } from 'element-plus/es/components/alert/index.mjs'
import 'element-plus/es/components/alert/style/css'
import AppSidebar from '@/components/layout/AppSidebar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'
import { viewRefreshKey } from '@/composables/useRefresh'
import { notice } from '@/composables/useErrorNotice'
</script>

<template>
  <div class="app-shell">
    <AppSidebar />

    <div class="app-main">
      <AppHeader />

      <main class="app-content">
        <ElAlert
          v-if="notice"
          class="notice-alert"
          :type="notice.type"
          :title="notice.text"
          show-icon
          :closable="false"
        />

        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" :key="viewRefreshKey" />
          </Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>

<style scoped lang="scss">
.app-shell {
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: $bg-page;
}

.app-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.app-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 4px 28px 32px;
}

.notice-alert {
  position: fixed;
  top: calc(#{$header-height} + 16px);
  left: 50%;
  z-index: 3000;
  width: min(440px, calc(100vw - 40px));
  border-radius: 10px;
  box-shadow: $shadow-float;
  transform: translateX(-50%);

  :deep(.el-alert__close-btn) {
    display: none;
  }
}

@media (max-width: 960px) {
  .app-content {
    padding: 4px 18px 24px;
  }
}
</style>
