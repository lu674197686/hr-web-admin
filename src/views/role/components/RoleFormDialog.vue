<script setup lang="ts">
import { reactive, watch } from 'vue'
import AppModal from '@/components/AppModal.vue'
import type { Role, RoleFormData } from '../data'

const props = defineProps<{
  open: boolean
  role: Role | null
  nextCode: string
}>()

const emit = defineEmits<{
  close: []
  submit: [data: RoleFormData]
}>()

const form = reactive<RoleFormData>({ name: '', description: '' })
const errors = reactive<Record<string, string>>({})

watch(
  () => props.open,
  (open) => {
    if (!open) return

    form.name = props.role?.name ?? ''
    form.description = props.role?.description ?? ''
    Object.keys(errors).forEach((key) => delete errors[key])
  },
)

function handleSubmit() {
  Object.keys(errors).forEach((key) => delete errors[key])

  if (!form.name.trim()) {
    errors.name = '请输入角色名称'
    return
  }

  emit('submit', {
    name: form.name.trim(),
    description: form.description.trim(),
  })
}
</script>

<template>
  <AppModal :open="open" :title="role ? '编辑角色' : '新增角色'" width="500px" @close="emit('close')">
    <form class="role-form" @submit.prevent="handleSubmit">
      <label class="field">
        <span class="field__label">角色编号</span>
        <input class="field__control is-readonly" type="text" :value="role?.code ?? nextCode" readonly />
      </label>

      <label class="field">
        <span class="field__label">角色名称</span>
        <input
          v-model="form.name"
          class="field__control"
          :class="{ 'is-error': errors.name }"
          type="text"
          placeholder="请输入角色名称"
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
.role-form {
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

  &__textarea {
    height: auto;
    padding: 10px 12px;
    line-height: 1.7;
    resize: vertical;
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
