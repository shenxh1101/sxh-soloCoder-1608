import { create } from 'zustand'
import type {
  InventoryTask, InventoryItem, InventoryTaskFormData, Asset
} from '../types'
import { mockInventoryTasks, mockInventoryItems } from '../data/mockData'
import { getStorage, setStorage } from '../utils/storage'
import { generateId } from '../utils/format'
import { useAssetStore } from './useAssetStore'
import { useTimelineStore } from './useTimelineStore'

interface InventoryState {
  tasks: InventoryTask[]
  items: InventoryItem[]
  initData: () => void
  createTask: (data: InventoryTaskFormData, createdBy: string) => InventoryTask
  startTask: (taskId: string) => void
  completeTask: (taskId: string, operatorId?: string, operatorName?: string) => boolean
  cancelTask: (taskId: string) => void
  getTaskById: (taskId: string) => InventoryTask | undefined
  getItemsByTaskId: (taskId: string) => InventoryItem[]
  getEnrichedItemsByTaskId: (taskId: string) => (InventoryItem & { asset?: Asset })[]
  updateInventoryItem: (itemId: string, actualQuantity: number, differenceReason?: string, operatorId?: string, operatorName?: string) => void
  getReportData: (taskId: string) => {
    totalItems: number
    checkedItems: number
    pendingItems: number
    totalBookQty: number
    totalActualQty: number
    surplusCount: number
    deficitCount: number
    surplusItems: (InventoryItem & { asset?: Asset })[]
    deficitItems: (InventoryItem & { asset?: Asset })[]
    pendingItemsList: (InventoryItem & { asset?: Asset })[]
    surplusAmount: number
    deficitAmount: number
  }
  getPendingCount: () => number
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  tasks: [],
  items: [],

  initData: () => {
    const storedTasks = getStorage<InventoryTask[]>('inventory_tasks', null)
    const storedItems = getStorage<InventoryItem[]>('inventory_items', null)
    set({
      tasks: storedTasks || mockInventoryTasks,
      items: storedItems || mockInventoryItems
    })
    if (!storedTasks) setStorage('inventory_tasks', mockInventoryTasks)
    if (!storedItems) setStorage('inventory_items', mockInventoryItems)
  },

  createTask: (data, createdBy) => {
    const { searchAssets } = useAssetStore.getState()
    const now = new Date().toISOString()
    const taskId = 'inv_' + generateId()
    const newTask: InventoryTask = {
      ...data,
      id: taskId,
      createdBy,
      status: 'DRAFT',
      createdAt: now
    }

    let targetAssets: Asset[] = []
    if (data.scopeValue === 'all') {
      targetAssets = useAssetStore.getState().assets
    } else if (data.scopeType === 'DEPARTMENT') {
      targetAssets = searchAssets({ departmentId: data.scopeValue })
    } else {
      targetAssets = searchAssets({ categoryId: data.scopeValue })
    }

    const newItems: InventoryItem[] = targetAssets.map(asset => ({
      id: 'inv_itm_' + generateId(),
      taskId,
      assetId: asset.id,
      bookQuantity: 1,
      status: 'PENDING'
    }))

    const tasks = [...get().tasks, newTask]
    const items = [...get().items, ...newItems]
    set({ tasks, items })
    setStorage('inventory_tasks', tasks)
    setStorage('inventory_items', items)
    return newTask
  },

  startTask: (taskId) => {
    const tasks = get().tasks.map(t =>
      t.id === taskId ? { ...t, status: 'IN_PROGRESS' as const } : t
    )
    set({ tasks })
    setStorage('inventory_tasks', tasks)
  },

  completeTask: (taskId, operatorId, operatorName) => {
    const taskItems = get().items.filter(i => i.taskId === taskId)
    const hasPending = taskItems.some(i => i.status === 'PENDING')
    if (hasPending) return false

    const now = new Date().toISOString()
    const tasks = get().tasks.map(t =>
      t.id === taskId ? { ...t, status: 'COMPLETED' as const, completedAt: now } : t
    )
    set({ tasks })
    setStorage('inventory_tasks', tasks)

    if (operatorId && operatorName) {
      const enrichedItems = get().getEnrichedItemsByTaskId(taskId)
      enrichedItems.forEach(item => {
        if (item.status === 'CHECKED' && item.actualQuantity !== undefined && item.actualQuantity !== item.bookQuantity) {
          const diff = item.actualQuantity - item.bookQuantity
          const diffText = diff > 0 ? `盘盈${diff}` : `盘亏${Math.abs(diff)}`
          useTimelineStore.getState().addEvent({
            assetId: item.assetId,
            type: 'INVENTORY_DIFF',
            operatorId,
            operatorName,
            time: now,
            detail: `盘点差异：${diffText}（账面${item.bookQuantity}，实盘${item.actualQuantity}）${item.differenceReason ? '，原因：' + item.differenceReason : ''}`,
            relatedId: taskId
          })
        }
      })
    }

    return true
  },

  cancelTask: (taskId) => {
    const tasks = get().tasks.map(t =>
      t.id === taskId ? { ...t, status: 'CANCELLED' as const } : t
    )
    set({ tasks })
    setStorage('inventory_tasks', tasks)
  },

  getTaskById: (taskId) => get().tasks.find(t => t.id === taskId),

  getItemsByTaskId: (taskId) => get().items.filter(i => i.taskId === taskId),

  getEnrichedItemsByTaskId: (taskId) => {
    const { assets } = useAssetStore.getState()
    return get().items
      .filter(i => i.taskId === taskId)
      .map(item => ({
        ...item,
        asset: assets.find(a => a.id === item.assetId)
      }))
  },

  updateInventoryItem: (itemId, actualQuantity, differenceReason, operatorId, operatorName) => {
    const items = get().items.map(i =>
      i.id === itemId
        ? {
            ...i,
            actualQuantity,
            differenceReason: differenceReason || i.differenceReason,
            status: 'CHECKED' as const
          }
        : i
    )
    set({ items })
    setStorage('inventory_items', items)
  },

  getReportData: (taskId) => {
    const enrichedItems = get().getEnrichedItemsByTaskId(taskId)
    const checkedItems = enrichedItems.filter(i => i.status === 'CHECKED')
    const pendingItemsList = enrichedItems.filter(i => i.status === 'PENDING')
    const surplusItems = checkedItems.filter(i => (i.actualQuantity || 0) > i.bookQuantity)
    const deficitItems = checkedItems.filter(i => (i.actualQuantity || 0) < i.bookQuantity)

    const surplusAmount = surplusItems.reduce((sum, i) => {
      const price = i.asset?.price || 0
      return sum + price * ((i.actualQuantity || 0) - i.bookQuantity)
    }, 0)
    const deficitAmount = deficitItems.reduce((sum, i) => {
      const price = i.asset?.price || 0
      return sum + price * (i.bookQuantity - (i.actualQuantity || 0))
    }, 0)

    return {
      totalItems: enrichedItems.length,
      checkedItems: checkedItems.length,
      pendingItems: pendingItemsList.length,
      totalBookQty: enrichedItems.reduce((sum, i) => sum + i.bookQuantity, 0),
      totalActualQty: checkedItems.reduce((sum, i) => sum + (i.actualQuantity || 0), 0),
      surplusCount: surplusItems.length,
      deficitCount: deficitItems.length,
      surplusItems,
      deficitItems,
      pendingItemsList,
      surplusAmount,
      deficitAmount
    }
  },

  getPendingCount: () =>
    get().tasks.filter(t => t.status === 'DRAFT' || t.status === 'IN_PROGRESS').length
}))
