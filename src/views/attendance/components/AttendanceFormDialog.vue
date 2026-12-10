<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { ElConfigProvider } from 'element-plus/es/components/config-provider/index.mjs'
import { ElDatePicker } from 'element-plus/es/components/date-picker/index.mjs'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/es/components/date-picker/style/css'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import {
  attendanceStatuses,
  type AttendanceFormData,
  type AttendanceRecord,
  type EmployeeOption,
} from '../data'

const props = defineProps<{
  open: boolean
  attendance: AttendanceRecord | null
  employees: EmployeeOption[]
}>()

const emit = defineEmits<{
  close: []
  submit: [data: AttendanceFormData]
}>()

function today() {
  return new Date().toISOString().slice(0, 10)
}

const form = reactive<AttendanceFormData>({
  employeeCode: '',
  date: today(),
  status: '正常',
})

const errors = reactive<Record<string, string>>({})

const employeeList = computed<EmployeeOption[]>(() => {
  if (!props.attendance) return props.employees
  if (props.employees.some((item) => item.code === props.attendance?.employeeCode)) {
    return props.employees
  }

  return [
    {
      code: props.attendance.employeeCode,
      name: props.attendance.employeeName,
      deptName: props.attendance.departmentName,
    },
    ...props.employees,
  ]
})

watch(
  () => props.open,
  (open) => {
    if (!open) return

    form.employeeCode = props.attendance?.employeeCode ?? ''
    form.date = props.attendance?.date ?? today()
    form.status = props.attendance?.status ?? '正常'
    Object.keys(errors).forEach((key) => delete errors[key])
  },
)

function handleSubmit() {
  Object.keys(errors).forEach((key) => delete errors[key])

  if (!form.employeeCode) errors.employeeCode = '请选择员工'
  if (!form.date) errors.date = '请选择考勤日期'
  if (!form.status) errors.status = '请选择考勤状态'

  if (Object.keys(errors).length) return

  emit('submit', { ...form })
}
</script>

<template>
  <AppModal :open="open" :title="attendance ? '编辑考勤' : '新增考勤'" width="520px" @close="emit('close')">
    <form class="attendance-form" @submit.prevent="handleSubmit">
      <div class="attendance-form__grid">
        <label class="field">
          <span class="field__label">考勤编号</span>
          <input class="field__control is-readonly" type="text" :value="attendance?.id ?? '自动生成'" readonly />
        </label>

        <label class="field">
          <span class="field__label">日期</span>
          <ElConfigProvider :locale="zhCn">
            <ElDatePicker
              v-model="form.date"
              class="field__date"
              type="date"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              :clearable="false"
              :editable="false"
              :disabled="!!attendance"
            />
          </ElConfigProvider>
          <span v-if="errors.date" class="field__error">{{ errors.date }}</span>
        </label>

        <label class="field field--full">
          <span class="field__label">员工</span>
          <span class="field__select">
            <select
              v-model="form.employeeCode"
              class="field__control"
              :class="{ 'is-error': errors.employeeCode }"
              :disabled="!!attendance"
            >
              <option value="" disabled>请选择员工</option>
              <option v-for="employee in employeeList" :key="employee.code" :value="employee.code">
                {{ employee.code }} · {{ employee.name }} · {{ employee.deptName }}
              </option>
            </select>
            <AppIcon name="chevron-down" :size="13" />
          </span>
          <span v-if="errors.employeeCode" class="field__error">{{ errors.employeeCode }}</span>
        </label>

        <label class="field field--full">
          <span class="field__label">考勤状态</span>
          <span class="field__select">
            <select v-model="form.status" class="field__control">
              <option v-for="status in attendanceStatuses" :key="status" :value="status">
                {{ status }}
              </option>
            </select>
            <AppIcon name="chevron-down" :size="13" />
          </span>
          <span v-if="errors.status" class="field__error">{{ errors.status }}</span>
        </label>
      </div>

      <button type="submit" class="hidden-submit" tabindex="-1"></button>
    </form>

    <template #footer>
      <button type="button" class="btn-secondary" @click="emit('close')">取消</button>
      <button type="button" class="btn-primary" @click="handleSubmit">保存</button>
    </template>
  </AppModal>
</template>

<style scoped lang="scss">
.attendance-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;

  &--full {
    grid-column: span 2;
  }

  &__label {
    color: $text-500;
    font-size: 12px;
  }

  &__control {
    width: 100%;
    height: 40px;
    padding: 0 12px;
    border: 1px solid $border-strong;
    border-radius: 10px;
    background: $bg-card;
    color: $text-900;
    font-size: 12.5px;
    transition:
      border-color 0.2s ease,
      box-shadow 0.2s ease;

    &:focus {
      border-color: $green-400;
      box-shadow: 0 0 0 3px rgba(58, 138, 109, 0.1);
    }

    &.is-error {
      border-color: $red-500;
    }

    &.is-readonly {
      background: $bg-soft;
      color: $text-500;
      cursor: default;
    }

    &:disabled {
      background: $bg-soft;
      color: $text-500;
      cursor: default;
    }
  }

  &__date {
    width: 100%;

    :deep(.el-input__wrapper) {
      height: 40px;
      border-radius: 10px;
      box-shadow: 0 0 0 1px $border-strong inset;
    }

    :deep(.el-input__inner) {
      color: $text-900;
      font-size: 12.5px;
    }
  }

  &__select {
    position: relative;
    display: block;

    select {
      appearance: none;
      padding-right: 32px;
      cursor: pointer;
    }

    svg {
      position: absolute;
      top: 50%;
      right: 12px;
      color: $text-400;
      pointer-events: none;
      transform: translateY(-50%);
    }
  }

  &__error {
    color: $red-500;
    font-size: 11px;
  }
}

.hidden-submit {
  display: none;
}

@media (max-width: 560px) {
  .attendance-form__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .field--full {
    grid-column: auto;
  }
}
</style>
