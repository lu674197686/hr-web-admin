import { ref } from 'vue'

export type NoticeType = 'success' | 'error'

export interface Notice {
  type: NoticeType
  text: string
}

export const notice = ref<Notice | null>(null)

let timer: ReturnType<typeof setTimeout> | undefined

export function clearNotice() {
  notice.value = null
  if (timer) {
    clearTimeout(timer)
    timer = undefined
  }
}

function showNotice(type: NoticeType, text: string) {
  if (!text) return

  notice.value = { type, text }
  if (timer) clearTimeout(timer)
  timer = setTimeout(clearNotice, 2000)
}

export function showErrorNotice(text: string) {
  showNotice('error', text)
}

export function showSuccessNotice(text = '操作成功') {
  showNotice('success', text)
}
