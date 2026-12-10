<script setup lang="ts">
import { reactive, watch } from 'vue'
import AppModal from '@/components/AppModal.vue'
import type { Department, DepartmentFormData } from '../data'

const props = defineProps<{
  open: boolean
  department: Department | null
}>()

const emit = defineEmits<{
  close: []
  submit: [data: DepartmentFormData]
}>()

const form = reactive<DepartmentFormData>({ name: '' })
const errors = reactive<Record<string, string>>({})

watch(
  () => props.open,
  (open) => {
    if (!open) return

    form.name = props.department?.name ?? ''
    Object.keys(errors).forEach((key) => delete errors[key])
  },
)

function handleSubmit() {
  Object.keys(errors).forEach((key) => delete errors[key])

  if (!form.name.trim()) {
    errors.name = '请输入部门名称'
    return
  }

  emit('submit', { name: form.name.trim() })
}
</script>

<template>
  <AppModal :open="open" :title="department ? '编辑部门' : '新增部门'" width="500px" @close="emit('close')">
    <form class="department-form" @submit.prevent="handleSubmit">
      <label class="field">
        <span class="field__label">部门编号</span>
        <input class="field__control is-readonly" type="text" :value="department?.code ?? '自动生成'" readonly />
      </label>

      <label class="field">
        <span class="field__label">部门名称</span>
        <input
          v-model="form.name"
          class="field__control"
          :class="{ 'is-error': errors.name }"
          type="text"
          placeholder="请输入部门名称"
        />
        <span v-if="errors.name" class="field__error">{{ errors.name }}</span>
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
.department-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;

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

  &__error {
    color: $red-500;
    font-size: 11px;
  }
}

.hidden-submit {
  display: none;
}
</style>
