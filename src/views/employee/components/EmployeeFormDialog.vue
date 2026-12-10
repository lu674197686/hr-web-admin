<script setup lang="ts">
import { reactive, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import type { Employee, EmployeeFormData, SelectOption } from '../data'

const props = defineProps<{
  open: boolean
  employee: Employee | null
  departmentOptions: SelectOption[]
  roleOptions: SelectOption[]
}>()

const emit = defineEmits<{
  close: []
  submit: [data: EmployeeFormData]
}>()

function createEmptyForm(): EmployeeFormData {
  return {
    employeeNo: '',
    name: '',
    position: '',
    departmentId: '',
    roleId: '',
    archived: false,
  }
}

const form = reactive<EmployeeFormData>(createEmptyForm())
const errors = reactive<Record<string, string>>({})

watch(
  () => props.open,
  (open) => {
    if (!open) return

    Object.assign(form, createEmptyForm())
    Object.keys(errors).forEach((key) => delete errors[key])

    if (props.employee) {
      Object.assign(form, {
        employeeNo: props.employee.employeeNo,
        name: props.employee.name,
        position: props.employee.position,
        departmentId: props.employee.departmentId,
        roleId: props.employee.roleId,
        archived: props.employee.archived,
      })
    }
  },
)

function validate() {
  Object.keys(errors).forEach((key) => delete errors[key])

  if (!props.employee && !form.employeeNo.trim()) errors.employeeNo = '请输入员工编号'
  if (!form.name.trim()) errors.name = '请输入员工姓名'
  if (!form.position.trim()) errors.position = '请输入岗位'
  if (form.departmentId === '') errors.departmentId = '请选择所属部门'
  if (form.roleId === '') errors.roleId = '请选择角色'

  return Object.keys(errors).length === 0
}

function handleSubmit() {
  if (!validate()) return

  emit('submit', {
    ...form,
    employeeNo: form.employeeNo.trim(),
    name: form.name.trim(),
    position: form.position.trim(),
  })
}
</script>

<template>
  <AppModal :open="open" :title="employee ? '编辑员工' : '新增员工'" width="560px" @close="emit('close')">
    <form class="form-grid" @submit.prevent="handleSubmit">
      <label class="field">
        <span class="field__label">员工编号</span>
        <input
          v-model="form.employeeNo"
          class="field__control"
          :class="{ 'is-error': errors.employeeNo, 'is-readonly': employee }"
          type="text"
          maxlength="20"
          placeholder="请输入员工编号"
          :readonly="!!employee"
        />
        <span v-if="errors.employeeNo" class="field__error">{{ errors.employeeNo }}</span>
      </label>

      <label class="field">
        <span class="field__label">员工姓名</span>
        <input
          v-model="form.name"
          class="field__control"
          :class="{ 'is-error': errors.name }"
          type="text"
          maxlength="50"
          placeholder="请输入姓名"
        />
        <span v-if="errors.name" class="field__error">{{ errors.name }}</span>
      </label>

      <label class="field">
        <span class="field__label">岗位</span>
        <input
          v-model="form.position"
          class="field__control"
          :class="{ 'is-error': errors.position }"
          type="text"
          maxlength="50"
          placeholder="请输入岗位名称"
        />
        <span v-if="errors.position" class="field__error">{{ errors.position }}</span>
      </label>

      <label class="field">
        <span class="field__label">所属部门</span>
        <span class="field__select">
          <select v-model.number="form.departmentId" class="field__control" :class="{ 'is-error': errors.departmentId }">
            <option value="" disabled>请选择部门</option>
            <option v-for="dept in departmentOptions" :key="dept.value" :value="dept.value">
              {{ dept.label }}
            </option>
          </select>
          <AppIcon name="chevron-down" :size="14" />
        </span>
        <span v-if="errors.departmentId" class="field__error">{{ errors.departmentId }}</span>
      </label>

      <label class="field">
        <span class="field__label">角色</span>
        <span class="field__select">
          <select v-model.number="form.roleId" class="field__control" :class="{ 'is-error': errors.roleId }">
            <option value="" disabled>请选择角色</option>
            <option v-for="role in roleOptions" :key="role.value" :value="role.value">
              {{ role.label }}
            </option>
          </select>
          <AppIcon name="chevron-down" :size="14" />
        </span>
        <span v-if="errors.roleId" class="field__error">{{ errors.roleId }}</span>
      </label>

      <label v-if="employee" class="field">
        <span class="field__label">在职状态</span>
        <span class="field__select">
          <select v-model="form.archived" class="field__control">
            <option :value="false">在职</option>
            <option :value="true">离职</option>
          </select>
          <AppIcon name="chevron-down" :size="14" />
        </span>
      </label>

      <button type="submit" class="hidden-submit" tabindex="-1"></button>
    </form>

    <template #footer>
      <button type="button" class="btn-secondary" @click="emit('close')">取消</button>
      <button type="button" class="btn-primary" @click="handleSubmit">保存</button>
    </template>
  </AppModal>
</template>

<style scoped lang="scss">
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;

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
  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
