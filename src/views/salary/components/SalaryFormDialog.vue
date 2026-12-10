<script setup lang="ts">
import { computed, reactive, watch } from 'vue'
import { ElConfigProvider } from 'element-plus/es/components/config-provider/index.mjs'
import { ElDatePicker } from 'element-plus/es/components/date-picker/index.mjs'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/es/components/date-picker/style/css'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import type { EmployeeOption, SalaryFormData, SalaryRecord } from '../data'

const props = defineProps<{
  open: boolean
  salary: SalaryRecord | null
  employees: EmployeeOption[]
}>()

const emit = defineEmits<{
  close: []
  submit: [data: SalaryFormData]
}>()

function currentMonth() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const form = reactive<SalaryFormData>({
  employeeCode: '',
  month: currentMonth(),
  amount: 0,
})

const errors = reactive<Record<string, string>>({})

const employeeList = computed<EmployeeOption[]>(() => {
  if (!props.salary) return props.employees
  if (props.employees.some((item) => item.code === props.salary?.employeeCode)) return props.employees

  return [
    {
      code: props.salary.employeeCode,
      name: props.salary.employeeName,
      deptName: props.salary.departmentName,
    },
    ...props.employees,
  ]
})

watch(
  () => props.open,
  (open) => {
    if (!open) return

    form.employeeCode = props.salary?.employeeCode ?? ''
    form.month = props.salary?.month ?? currentMonth()
    form.amount = props.salary?.amount ?? 0
    Object.keys(errors).forEach((key) => delete errors[key])
  },
)

function handleSubmit() {
  Object.keys(errors).forEach((key) => delete errors[key])

  if (!form.employeeCode) errors.employeeCode = '请选择员工'
  if (!form.month) errors.month = '请选择月份'
  if (!form.amount || form.amount <= 0) errors.amount = '请输入有效的薪资金额'

  if (Object.keys(errors).length) return

  emit('submit', { ...form })
}
</script>

<template>
  <AppModal :open="open" :title="salary ? '编辑薪资' : '新增薪资'" width="520px" @close="emit('close')">
    <form class="salary-form" @submit.prevent="handleSubmit">
      <div class="salary-form__grid">
        <label class="field">
          <span class="field__label">薪资编号</span>
          <input class="field__control is-readonly" type="text" :value="salary?.id ?? '自动生成'" readonly />
        </label>

        <label class="field">
          <span class="field__label">月份</span>
          <ElConfigProvider :locale="zhCn">
            <ElDatePicker
              v-model="form.month"
              class="field__date"
              type="month"
              format="YYYY 年 MM 月"
              value-format="YYYY-MM"
              placeholder="选择月份"
              :clearable="false"
              :editable="false"
              :disabled="!!salary"
            />
          </ElConfigProvider>
          <span v-if="errors.month" class="field__error">{{ errors.month }}</span>
        </label>

        <label class="field field--full">
          <span class="field__label">员工</span>
          <span class="field__select">
            <select
              v-model="form.employeeCode"
              class="field__control"
              :class="{ 'is-error': errors.employeeCode, 'is-readonly': salary }"
              :disabled="!!salary"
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
          <span class="field__label">金额</span>
          <span class="field__money">
            <i>¥</i>
            <input
              v-model.number="form.amount"
              class="field__control"
              :class="{ 'is-error': errors.amount }"
              type="number"
              min="0"
              step="0.01"
              placeholder="请输入薪资金额"
            />
          </span>
          <span v-if="errors.amount" class="field__error">{{ errors.amount }}</span>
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
.salary-form__grid {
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

    &::placeholder {
      color: $text-300;
    }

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

  &__money {
    position: relative;
    display: block;

    i {
      position: absolute;
      top: 50%;
      left: 12px;
      color: $text-400;
      font-size: 12.5px;
      font-style: normal;
      transform: translateY(-50%);
    }

    input {
      padding-left: 26px;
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
  .salary-form__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .field--full {
    grid-column: auto;
  }
}
</style>
