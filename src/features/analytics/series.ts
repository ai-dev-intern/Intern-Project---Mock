import type { Publication } from '@/types/content'
import { dayKey } from '@/utils/content'

export function activitySeries(history: Publication[], days: number, now = new Date()) {
  const buckets = new Map<string, number>()
  history
    .filter((post) => post.status === 'Published')
    .forEach((post) => {
      const key = dayKey(new Date(post.date))
      buckets.set(key, (buckets.get(key) ?? 0) + 1)
    })
  const groupSize = Math.ceil(days / 10)
  return Array.from({ length: Math.ceil(days / groupSize) }, (_, index) => {
    const start = new Date(now)
    start.setDate(start.getDate() - days + 1 + index * groupSize)
    let count = 0
    let end = start
    for (let offset = 0; offset < groupSize && index * groupSize + offset < days; offset++) {
      end = new Date(start)
      end.setDate(start.getDate() + offset)
      count += buckets.get(dayKey(end)) ?? 0
    }
    return { label: end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), count }
  })
}
