import { create } from 'zustand'

export const scenarios = [
  'Success',
  'Invalid request',
  'Unauthorized',
  'Expired access',
  'Rate limited',
  'Network timeout',
  'Server error',
  'Partial publishing failure',
] as const
export type Scenario = (typeof scenarios)[number]
export const defaultFlags = {
  interview: true,
  intelligence: true,
  readiness: true,
  consistency: true,
  scheduling: true,
  publishing: true,
}
export type Flag = keyof typeof defaultFlags
export type RequestLog = {
  id: string
  method: string
  endpoint: string
  payload: unknown
  status: number
  response: unknown
  duration: number
}
type DeveloperState = {
  scenario: Scenario
  flags: typeof defaultFlags
  logs: RequestLog[]
  setScenario: (scenario: Scenario) => void
  toggle: (flag: Flag) => void
  record: (log: RequestLog) => void
  clear: () => void
}
export const useDeveloper = create<DeveloperState>((set) => ({
  scenario: 'Success',
  flags: defaultFlags,
  logs: [],
  setScenario: (scenario) => set({ scenario }),
  toggle: (flag) => set(({ flags }) => ({ flags: { ...flags, [flag]: !flags[flag] } })),
  record: (log) => set(({ logs }) => ({ logs: [log, ...logs].slice(0, 30) })),
  clear: () => set({ logs: [] }),
}))
