<script setup lang="ts">
import { ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import { fetchSalarySummary, type SalarySummary } from '@/api/salary'
import { formatMonth, type SalaryRecord } from '../data'

const props = defineProps<{
  open: boolean
  salary: SalaryRecord | null
}>()

const emit = defineEmits<{ close: [] }>()

const summary = ref<SalarySummary | null>(null)
const loading = ref(false)
const loadError = ref('')

async function loadSummary() {
  if (!props.salary) return

  loading.value = true
  loadError.value = ''
  summary.value = null

  try {
    summary.value = await fetchSalarySummary(props.salary.month, props.salary.departmentId)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '汇总数据加载失败'
  } finally {
    loading.value = false
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) loadSummary()
  },
)
</script>

<template>
  <AppModal :open="open" title="薪资详情" width="520px" @close="emit('close')">
    <template v-if="salary">
      <div class="profile">
        <div class="profile__icon">
          <AppIcon name="wallet" :size="22" />
        </div>
        <div class="profile__info">
          <p class="profile__name">{{ salary.employeeName }} · {{ formatMonth(salary.month) }}</p>
          <p class="profile__meta">{{ salary.employeeCode }} · {{ salary.departmentName }}</p>
        </div>
        <span class="profile__amount">¥{{ salary.amount.toLocaleString() }}</span>
      </div>

      <section class="section">
        <h4 class="section__title">薪资基本信息</h4>
        <dl class="info-grid">
          <div class="info-grid__item">
            <dt>薪资编号</dt>
            <dd>{{ salary.id }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>员工编号</dt>
            <dd>{{ salary.employeeCode }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>员工姓名</dt>
            <dd>{{ salary.employeeName }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>部门</dt>
            <dd>{{ salary.departmentId }} · {{ salary.departmentName || '—' }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>薪资月份</dt>
            <dd>{{ formatMonth(salary.month) }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>金额</dt>
            <dd>¥{{ salary.amount.toLocaleString() }}</dd>
          </div>
        </dl>
      </section>

      <section class="section">
        <h4 class="section__title">部门月度汇总</h4>
        <div class="summary-head" :class="{ 'is-loading': loading }">
          <div>
            <p class="summary-head__label">{{ formatMonth(salary.month) }} 部门薪资总额</p>
            <p class="summary-head__value">¥{{ (summary?.totalAmount ?? 0).toLocaleString() }}</p>
          </div>
          <span class="summary-head__meta">{{ summary?.items.length ?? 0 }} 个部门</span>
        </div>

        <ul v-if="summary?.items.length" class="summary-list" :class="{ 'is-loading': loading }">
          <li v-for="item in summary.items" :key="item.departmentId">
            <span class="summary-list__name">{{ item.name }}</span>
            <span class="summary-list__count">{{ item.headcount }} 人</span>
            <span class="summary-list__amount">¥{{ item.totalAmount.toLocaleString() }}</span>
          </li>
        </ul>
        <p v-else-if="!loading && !loadError" class="summary-empty">暂无部门汇总数据</p>
        <p v-if="loadError" class="load-error">{{ loadError }}</p>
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
  padding-bottom: 14px;
  border-bottom: 1px solid $border;

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 42px;
    border-radius: 13px;
    background: $green-100;
    color: $green-700;
  }

  &__info {
    flex: 1;
    min-width: 0;
  }

  &__name {
    color: $text-900;
    font-size: 15px;
    font-weight: 600;
  }

  &__meta {
    margin-top: 5px;
    color: $text-400;
    font-size: 11.5px;
  }

  &__amount {
    color: $green-900;
    font-size: 20px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
}

.section {
  margin-top: 14px;

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px 14px;
  padding: 12px 14px;
  border-radius: $radius-md;
  background: $bg-soft;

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

.summary-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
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

  &__meta {
    padding: 4px 10px;
    border-radius: 999px;
    background: $green-100;
    color: $green-700;
    font-size: 11px;
    font-weight: 500;
    white-space: nowrap;
  }
}

.summary-list {
  margin-top: 8px;
  padding: 4px 16px;
  border-radius: $radius-md;
  background: $bg-soft;

  &.is-loading {
    opacity: 0.6;
  }

  li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 9px 0;
    font-size: 12.5px;

    & + li {
      border-top: 1px dashed $border-strong;
    }
  }

  &__name {
    flex: 1;
    color: $text-700;
  }

  &__count {
    color: $text-400;
    font-size: 11.5px;
  }

  &__amount {
    color: $text-900;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
}

.summary-empty {
  margin-top: 8px;
  padding: 16px;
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
</style>
