import { onUnmounted, ref } from 'vue'

type RefreshHandler = () => void | Promise<void>

const handlers = new Set<RefreshHandler>()

export const viewRefreshKey = ref(0)

export function onRefresh(handler: RefreshHandler) {
  handlers.add(handler)
  onUnmounted(() => handlers.delete(handler))
}

export function triggerRefresh() {
  if (!handlers.size) {
    viewRefreshKey.value += 1
    return
  }

  handlers.forEach((handler) => void handler())
}
