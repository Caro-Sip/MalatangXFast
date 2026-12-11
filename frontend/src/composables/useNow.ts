import { onMounted, onUnmounted, ref } from 'vue'

export function formatRelativeTime(iso: string, nowDate: Date): string {
  const created = new Date(iso)
  if (Number.isNaN(created.getTime())) return ''
  const diffSec = Math.max(0, Math.floor((nowDate.getTime() - created.getTime()) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} min ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} hr ago`
  return `${Math.floor(diffHr / 24)} d ago`
}

export function useNow(intervalMs = 15_000) {
  const now = ref(new Date())
  let timer: ReturnType<typeof setInterval> | null = null

  onMounted(() => {
    timer = setInterval(() => {
      now.value = new Date()
    }, intervalMs)
  })

  onUnmounted(() => {
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
  })

  return { now }
}
