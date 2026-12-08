import { create } from 'zustand'
type Notice = { id: string; text: string; kind: 'success' | 'error' }
export const useNotifications = create<{ items: Notice[] }>(() => ({ items: [] }))
export function dismiss(id: string) {
  useNotifications.setState(({ items }) => ({ items: items.filter((item) => item.id !== id) }))
}
export function notify(text: string, kind: Notice['kind'] = 'success') {
  const id = crypto.randomUUID()
  useNotifications.setState(({ items }) => ({ items: [...items.slice(-3), { id, text, kind }] }))
  setTimeout(() => dismiss(id), 5300)
}
export function notifyError(error: unknown) {
  notify(error instanceof Error ? error.message : 'Something went wrong.', 'error')
}
