<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import { fetchAttendanceDetail, type AttendanceItem } from '@/api/attendance'
import { statusClass, type AttendanceRecord } from '../data'

const props = defineProps<{
  open: boolean
  attendance: AttendanceRecord | null
}>()

const emit = defineEmits<{ close: [] }>()

const detail = ref<AttendanceItem | null>(null)
const loading = ref(false)
const loadError = ref('')

const view = computed(() => detail.value ?? props.attendance)

async function loadDetail() {
  if (!props.attendance) return

  loading.value = true
  loadError.value = ''
  detail.value = null

  try {
    detail.value = await fetchAttendanceDetail(props.attendance.id)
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
</script>

<template>
  <AppModal :open="open" title="考勤详情" width="520px" @close="emit('close')">
    <template v-if="view">
      <div class="profile" :class="{ 'is-loading': loading }">
        <div class="profile__icon">
          <AppIcon name="clock" :size="22" />
        </div>
        <div class="profile__info">
          <p class="profile__name">{{ view.employeeName }} · {{ view.date }}</p>
          <p class="profile__meta">{{ view.employeeCode }} · {{ view.departmentName || '—' }}</p>
        </div>
        <span class="status" :class="`status--${statusClass(view.status)}`">
          {{ view.status }}
        </span>
      </div>

      <section class="section">
        <h4 class="section__title">考勤基本信息</h4>
        <dl class="info-grid" :class="{ 'is-loading': loading }">
          <div class="info-grid__item">
            <dt>考勤编号</dt>
            <dd>{{ view.id }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>员工编号</dt>
            <dd>{{ view.employeeCode }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>员工姓名</dt>
            <dd>{{ view.employeeName }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>部门</dt>
            <dd>{{ view.departmentId }} · {{ view.departmentName || '—' }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>考勤日期</dt>
            <dd>{{ view.date }}</dd>
          </div>
          <div class="info-grid__item">
            <dt>考勤状态</dt>
            <dd>{{ view.status }}</dd>
          </div>
        </dl>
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

  &.is-loading {
    opacity: 0.6;
  }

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
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;

  &::before {
    content: '';
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }

  &--normal {
    background: #e9f6ee;
    color: #2f7d5f;
  }

  &--late {
    background: #fdf1dc;
    color: #b5781c;
  }

  &--early {
    background: #f8f1d8;
    color: #9a8524;
  }

  &--absent {
    background: #fcebe8;
    color: #c14b3c;
  }

  &--leave {
    background: #e9f0fb;
    color: #4a6b9d;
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

.load-error {
  margin-top: 10px;
  color: $red-500;
  font-size: 11.5px;
}
</style>
