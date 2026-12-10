<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import { fetchDepartmentDetail, type DepartmentDetail } from '@/api/department'
import { monthOptions, type Department } from '../data'

const props = defineProps<{
  open: boolean
  department: Department | null
}>()

const emit = defineEmits<{ close: [] }>()

const month = ref(monthOptions[0]?.value ?? '')
const detail = ref<DepartmentDetail | null>(null)
const loading = ref(false)
const loadError = ref('')

function formatTime(value: string) {
  if (!value) return '—'
  return value.includes('T') ? value.replace('T', ' ').slice(0, 16) : value
}

const view = computed(() => ({
  code: detail.value ? String(detail.value.id) : props.department?.code ?? '',
  name: detail.value?.name ?? props.department?.name ?? '',
  headcount: detail.value?.headcount ?? props.department?.headcount ?? 0,
  createdAt: formatTime(detail.value?.createTime ?? props.department?.createdAt ?? ''),
}))

const stats = computed(() => ({
  salaryTotal: detail.value?.salaryTotal ?? 0,
  anomalyEmployees: detail.value?.anomalyEmployees ?? 0,
}))

async function loadDetail() {
  if (!props.department?.id || !month.value) return

  loading.value = true
  loadError.value = ''
  detail.value = null

  try {
    detail.value = await fetchDepartmentDetail(props.department.id, month.value)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '月度数据加载失败'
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

watch(month, () => {
  if (props.open) loadDetail()
})
</script>

<template>
  <AppModal :open="open" title="部门详情" width="540px" @close="emit('close')">
    <template v-if="department">
      <div class="profile">
        <div class="profile__icon">
          <AppIcon name="building" :size="22" />
        </div>
        <div>
          <p class="profile__name">{{ view.name }}</p>
          <p class="profile__meta">编号 {{ view.code }} · 在职 {{ view.headcount }} 人</p>
        </div>
      </div>

      <section class="section">
        <h4 class="section__title">部门基本信息</h4>
        <dl class="info-grid">
          <div class="info-grid__item">
            <dt>部门编号</dt>
            <dd>{{ view.code }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>部门名称</dt>
            <dd>{{ view.name }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>在职人数</dt>
            <dd>{{ view.headcount }} 人</dd>
          </div>
          <div class="info-grid__item">
            <dt>建立时间</dt>
            <dd>{{ view.createdAt }}</dd>
          </div>
        </dl>
      </section>

      <section class="section">
        <header class="section__head">
          <h4 class="section__title">月度数据</h4>
          <span class="month-select">
            <select v-model="month" aria-label="选择统计月份">
              <option v-for="item in monthOptions" :key="item.value" :value="item.value">
                {{ item.label }}
              </option>
            </select>
            <AppIcon name="chevron-down" :size="12" />
          </span>
        </header>

        <div class="stats" :class="{ 'is-loading': loading }">
          <div class="stats__card">
            <span class="stats__label">薪资总额</span>
            <strong class="stats__value">¥{{ stats.salaryTotal.toLocaleString() }}</strong>
            <span class="stats__hint">{{ month }} 月度汇总</span>
          </div>
          <div class="stats__card stats__card--warn">
            <span class="stats__label">考勤异常人数</span>
            <strong class="stats__value">{{ stats.anomalyEmployees }} 人</strong>
            <span class="stats__hint">{{ month }} 月度汇总</span>
          </div>
        </div>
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
  margin-top: 18px;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;

    .section__title {
      margin-bottom: 0;
    }
  }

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
  padding: 14px 16px;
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

.stats.is-loading {
  opacity: 0.55;
}

.load-error {
  margin-top: 10px;
  color: $red-500;
  font-size: 11.5px;
}

.month-select {
  position: relative;
  display: inline-flex;

  select {
    height: 30px;
    padding: 0 28px 0 10px;
    border: 1px solid $border-strong;
    border-radius: 8px;
    background: $bg-card;
    color: $text-700;
    font-size: 11.5px;
    appearance: none;
    cursor: pointer;

    &:focus {
      border-color: $green-400;
    }
  }

  svg {
    position: absolute;
    top: 50%;
    right: 9px;
    color: $text-400;
    pointer-events: none;
    transform: translateY(-50%);
  }
}

.stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;

  &__card {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 14px 16px;
    border: 1px solid $green-200;
    border-radius: $radius-md;
    background: linear-gradient(135deg, $green-50 0%, #fbfdfb 100%);

    &--warn {
      border-color: #f0e0c4;
      background: linear-gradient(135deg, #fdf7ec 0%, #fffdf9 100%);
    }
  }

  &__label {
    color: $text-500;
    font-size: 11.5px;
  }

  &__value {
    color: $green-900;
    font-size: 22px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  &__card--warn &__value {
    color: $amber-600;
  }

  &__hint {
    color: $text-400;
    font-size: 10.5px;
  }
}
</style>
