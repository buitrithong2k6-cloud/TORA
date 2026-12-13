import type { IconName } from '../ui/index.ts'

export type AppTab = 'library' | 'notes' | 'settings'

export interface NavItem {
  readonly id: AppTab
  readonly label: string
  readonly icon: IconName
}

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'library', label: 'Thư viện', icon: 'library' },
  { id: 'notes', label: 'Ghi chú', icon: 'notes' },
  { id: 'settings', label: 'Cài đặt', icon: 'settings' },
]
