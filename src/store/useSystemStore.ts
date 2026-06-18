import { create } from 'zustand'
import type { UserRole } from '../types'
import { getStorage, setStorage } from '../utils/storage'
import { useAssetStore } from './useAssetStore'
import { useRequisitionStore } from './useRequisitionStore'
import { useInventoryStore } from './useInventoryStore'
import { useTimelineStore } from './useTimelineStore'

interface SystemState {
  currentUserId: string
  currentRole: UserRole
  sidebarCollapsed: boolean
  setCurrentUser: (userId: string) => void
  toggleSidebar: () => void
  initAllData: () => void
  getCurrentUser: () => ReturnType<typeof useAssetStore.getState>['users'][number] | undefined
}

export const useSystemStore = create<SystemState>((set, get) => ({
  currentUserId: getStorage('current_user_id', 'usr_1'),
  currentRole: getStorage<UserRole>('current_role', 'ADMIN'),
  sidebarCollapsed: false,

  initAllData: () => {
    useAssetStore.getState().initData()
    useRequisitionStore.getState().initData()
    useInventoryStore.getState().initData()
    useTimelineStore.getState().initData()
  },

  setCurrentUser: (userId) => {
    const { users } = useAssetStore.getState()
    const user = users.find(u => u.id === userId)
    if (user) {
      set({ currentUserId: userId, currentRole: user.role })
      setStorage('current_user_id', userId)
      setStorage('current_role', user.role)
    }
  },

  toggleSidebar: () => set(s => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  getCurrentUser: () => {
    const { users } = useAssetStore.getState()
    return users.find(u => u.id === get().currentUserId)
  }
}))
