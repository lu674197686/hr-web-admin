<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppModal from '@/components/AppModal.vue'
import StatusBadge from './StatusBadge.vue'
import { fetchEmployeeDetail, type EmployeeDetail } from '@/api/employee'
import { getAvatarTone, type Employee } from '../data'

const props = defineProps<{
  open: boolean
  employee: Employee | null
}>()

const emit = defineEmits<{ close: [] }>()

const detail = ref<EmployeeDetail | null>(null)
const loading = ref(false)
const loadError = ref('')

const view = computed(() => detail.value ?? props.employee)

async function loadDetail() {
  if (!props.employee) return

  loading.value = true
  loadError.value = ''
  detail.value = null

  try {
    detail.value = await fetchEmployeeDetail(props.employee.id)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '详情加载失败'
  } finally {
    loading.value = false
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) loadDetail()
  },
)

const salaryMonth = computed(() => {
  if (loading.value) return '加载中...'
  return detail.value?.lastSalaryMonth ?? ''
})
</script>

<template>
  <AppModal :open="open" title="员工详情" width="580px" @close="emit('close')">
    <template v-if="view">
      <div class="profile" :class="{ 'is-loading': loading }">
        <div class="profile__avatar" :style="getAvatarTone(view.employeeNo)">{{ view.name.slice(0, 1) }}</div>
        <div class="profile__info">
          <p class="profile__name">
            {{ view.name }}
            <StatusBadge :archived="view.archived" />
          </p>
          <p class="profile__meta">{{ view.employeeNo }} · {{ view.departmentName }} · {{ view.position || '—' }}</p>
        </div>
      </div>

      <section class="section">
        <h4 class="section__title">基本信息</h4>
        <dl class="info-grid" :class="{ 'is-loading': loading }">
          <div class="info-grid__item">
            <dt>员工编号</dt>
            <dd>{{ view.employeeNo }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>员工姓名</dt>
            <dd>{{ view.name }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>所属部门</dt>
            <dd>{{ view.departmentId }} · {{ view.departmentName || '—' }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>角色</dt>
            <dd>{{ view.roleId }} · {{ view.roleName || '—' }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>岗位</dt>
            <dd>{{ view.position || '—' }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>在职状态</dt>
            <dd>{{ view.archived ? '离职' : '在职' }}</dd>
          </div>
        </dl>
      </section>

      <section class="section">
        <h4 class="section__title">最近薪资月份</h4>
        <div v-if="salaryMonth" class="salary-card" :class="{ 'is-loading': loading }">
          <div>
            <p class="salary-card__label">最近一次薪资记录</p>
            <p class="salary-card__value">{{ salaryMonth }}</p>
          </div>
        </div>
        <p v-else class="salary-empty">暂无薪资记录</p>
        <p v-if="loadError" class="load-error">{{ loadError }}</p>
      </section>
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

  &.is-loading {
    opacity: 0.6;
  }

  &__avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    font-size: 17px;
    font-weight: 600;
    flex-shrink: 0;
  }

  &__name {
    display: flex;
    align-items: center;
    gap: 9px;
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

  &.is-loading {
    opacity: 0.6;
  }

  &__item {
    min-width: 0;

    dt {
      color: $text-400;
      font-size: 11px;
    }

    dd {
      margin: 4px 0 0;
      overflow: hidden;
      color: $text-700;
      font-size: 12.5px;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  }
}

.salary-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 18px;
  border: 1px solid $green-200;
  border-radius: $radius-md;
  background: linear-gradient(135deg, $green-50 0%, #fbfdfb 100%);

  &.is-loading {
    opacity: 0.6;
  }

  &__label {
    color: $text-500;
    font-size: 11.5px;
  }

  &__value {
    margin-top: 5px;
    color: $green-900;
    font-size: 22px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
}

.salary-empty {
  padding: 18px;
  border-radius: $radius-md;
  background: $bg-soft;
  color: $text-400;
  font-size: 12px;
  text-align: center;
}

.load-error {
  margin-top: 10px;
  color: $red-500;
  font-size: 11.5px;
}

@media (max-width: 560px) {
  .info-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
