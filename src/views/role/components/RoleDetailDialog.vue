<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import { type Role } from '../data'

defineProps<{
  open: boolean
  role: Role | null
}>()

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <AppModal :open="open" title="角色详情" width="520px" @close="emit('close')">
    <template v-if="role">
      <div class="profile">
        <div class="profile__icon">
          <AppIcon name="shield" :size="22" />
        </div>
        <div>
          <p class="profile__name">{{ role.name }}</p>
          <p class="profile__meta">{{ role.code }} · 创建于 {{ role.createdAt }}</p>
        </div>
      </div>

      <section class="section">
        <h4 class="section__title">角色基本信息</h4>
        <dl class="info-grid">
          <div class="info-grid__item">
            <dt>角色编号</dt>
            <dd>{{ role.code }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>角色名称</dt>
            <dd>{{ role.name }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>建立时间</dt>
            <dd>{{ role.createdAt }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>在职人数</dt>
            <dd>{{ role.headcount }} 人</dd>
          </div>
        </dl>
      </section>

      <section class="section">
        <h4 class="section__title">角色绑定人数</h4>
        <div class="bind-card">
          <div class="bind-card__count">
            <strong>{{ role.headcount }}</strong>
            <span>名在职员工</span>
          </div>
        </div>
      </section>
    </template>

    <template #footer>
      <button type="button" class="btn-secondary" @click="emit('close')">关闭</button>
    </template>
  </AppModal>
</template>

<style scoped lang="scss">
.profile {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 18px;
  border-bottom: 1px solid $border;

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 14px;
    background: $green-100;
    color: $green-700;
  }

  &__name {
    color: $text-900;
    font-size: 16px;
    font-weight: 600;
  }

  &__meta {
    margin-top: 5px;
    color: $text-400;
    font-size: 11.5px;
  }
}

.section {
  margin-top: 20px;

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    color: $text-700;
    font-size: 12.5px;
    font-weight: 600;

    &::before {
      content: '';
      width: 3px;
      height: 12px;
      border-radius: 2px;
      background: $green-500;
    }
  }
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 20px;
  padding: 16px 18px;
  border-radius: $radius-md;
  background: $bg-soft;

  &__item {
    dt {
      color: $text-400;
      font-size: 11px;
    }

    dd {
      margin: 4px 0 0;
      color: $text-700;
      font-size: 12.5px;
    }
  }
}

.bind-card {
  padding: 16px 18px;
  border: 1px solid $green-200;
  border-radius: $radius-md;
  background: linear-gradient(135deg, $green-50 0%, #fbfdfb 100%);

  &__count {
    display: flex;
    align-items: baseline;
    gap: 8px;

    strong {
      color: $green-900;
      font-size: 26px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
    }

    span {
      color: $text-500;
      font-size: 11.5px;
    }
  }
}
</style>
