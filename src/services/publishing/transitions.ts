import { ServiceError } from '@/services/api/contracts'
import type { Status } from '@/types/content'

const transitions: Record<Status, Status[]> = {
  Scheduled: ['Published', 'Failed', 'Cancelled'],
  Failed: ['Published', 'Failed'],
  Published: [],
  Cancelled: [],
  Uncertain: [],
}
export function transition(from: Status, next: Status): Status {
  if (!transitions[from].includes(next))
    throw new ServiceError(409, 'This publishing status cannot be changed.')
  return next
}
