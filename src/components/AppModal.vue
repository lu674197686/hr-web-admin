<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    width?: string
  }>(),
  { width: '520px' },
)

const emit = defineEmits<{ close: [] }>()

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) emit('close')
}

watch(
  () => props.open,
  (open) => {
    document.body.style.overflow = open ? 'hidden' : ''
  },
  { immediate: true },
)

onMounted(() => document.addEventListener('keydown', onKeydown))

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-mask" @click.self="emit('close')">
        <div class="modal" :style="{ width }" role="dialog" aria-modal="true">
          <header class="modal__head">
            <h3 class="modal__title">{{ title }}</h3>
            <button class="modal__close" type="button" aria-label="关闭" @click="emit('close')">
              <AppIcon name="close" :size="15" />
            </button>
          </header>

          <div class="modal__body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="modal__foot">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(15, 47, 39, 0.36);
  backdrop-filter: blur(2px);
}

.modal {
  display: flex;
  flex-direction: column;
  max-width: 100%;
  max-height: 90vh;
  border-radius: $radius-xl;
  background: $bg-card;
  box-shadow: 0 32px 80px -24px rgba(15, 47, 39, 0.45);
  overflow: hidden;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 20px 24px 0;
  }

  &__title {
    color: $text-900;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.4px;
  }

  &__close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    border-radius: 8px;
    color: $text-400;
    transition: all 0.2s ease;

    &:hover {
      background: $bg-soft;
      color: $text-700;
    }
  }

  &__body {
    padding: 18px 24px 22px;
    overflow-y: auto;
  }

  &__foot {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 0 24px 22px;
  }
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;

  .modal {
    transition: transform 0.24s ease;
  }
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;

  .modal {
    transform: translateY(10px) scale(0.98);
  }
}
</style>
