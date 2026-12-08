import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Workspace = {
  theme: 'light' | 'dark'
  name: string
  goal: number
  linkedinLimit: number
  collapsed: boolean
  reminder: string
}
type State = Workspace & { update: (values: Partial<Workspace>) => void }
export const useWorkspace = create<State>()(
  persist(
    (set) => ({
      theme: 'light',
      name: 'Alex Morgan',
      goal: 5,
      linkedinLimit: 3000,
      collapsed: false,
      reminder: '',
      update: (values) => set(values),
    }),
    { name: 'contentstudio.workspace.v1' },
  ),
)
