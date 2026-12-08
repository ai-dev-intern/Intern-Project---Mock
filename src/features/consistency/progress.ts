import type { Publication } from '@/types/content'

export function weeklyProgress(history: Publication[], now = new Date()) {
  const start = new Date(now)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  start.setHours(0, 0, 0, 0)
  return history.filter(
    (post) =>
      post.status === 'Published' &&
      Date.parse(post.date) >= start.getTime() &&
      Date.parse(post.date) <= now.getTime(),
  ).length
}
