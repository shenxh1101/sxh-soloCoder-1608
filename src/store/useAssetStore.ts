import { create } from 'zustand'
import type {
  Asset, AssetFormData, Department, Category, User
} from '../types'
import {
  mockAssets, mockDepartments, mockCategories, mockUsers
} from '../data/mockData'
import { getStorage, setStorage } from '../utils/storage'
import { generateId } from '../utils/format'
import { useTimelineStore } from './useTimelineStore'

interface AssetState {
  assets: Asset[]
  departments: Department[]
  categories: Category[]
  users: User[]
  initData: () => void
  addAsset: (data: AssetFormData, operatorId?: string, operatorName?: string) => Asset
  updateAsset: (id: string, data: Partial<AssetFormData>, operatorId?: string, operatorName?: string) => void
  deleteAsset: (id: string) => void
  updateAssetStatus: (id: string, status: Asset['status'], operatorId?: string, operatorName?: string, detail?: string) => void
  getAssetById: (id: string) => Asset | undefined
  getAssetsInStock: () => Asset[]
  getAssetsByDepartment: (deptId: string) => Asset[]
  getAssetsByCategory: (catId: string) => Asset[]
  searchAssets: (query: {
    keyword?: string
    status?: string
    departmentId?: string
    categoryId?: string
  }) => Asset[]
  getStatistics: () => {
    totalCount: number
    totalValue: number
    inStockCount: number
    inUseCount: number
    repairingCount: number
    scrappedCount: number
    reservedCount: number
  }
}

export const useAssetStore = create<AssetState>((set, get) => ({
  assets: [],
  departments: [],
  categories: [],
  users: [],

  initData: () => {
    const storedAssets = getStorage<Asset[]>('assets', null)
    const storedDepts = getStorage<Department[]>('departments', null)
    const storedCats = getStorage<Category[]>('categories', null)
    const storedUsers = getStorage<User[]>('users', null)

    set({
      assets: storedAssets || mockAssets,
      departments: storedDepts || mockDepartments,
      categories: storedCats || mockCategories,
      users: storedUsers || mockUsers
    })

    if (!storedAssets) setStorage('assets', mockAssets)
    if (!storedDepts) setStorage('departments', mockDepartments)
    if (!storedCats) setStorage('categories', mockCategories)
    if (!storedUsers) setStorage('users', mockUsers)
  },

  addAsset: (data, operatorId, operatorName) => {
    const now = new Date().toISOString()
    const newAsset: Asset = {
      ...data,
      id: 'ast_' + generateId(),
      status: 'IN_STOCK',
      createdAt: now,
      updatedAt: now
    }
    const assets = [...get().assets, newAsset]
    set({ assets })
    setStorage('assets', assets)

    if (operatorId && operatorName) {
      useTimelineStore.getState().addEvent({
        assetId: newAsset.id,
        type: 'REGISTER',
        operatorId,
        operatorName,
        time: now,
        detail: `登记资产「${newAsset.name}」(${newAsset.code})`
      })
    }

    return newAsset
  },

  updateAsset: (id, data, operatorId, operatorName) => {
    const oldAsset = get().assets.find(a => a.id === id)
    const now = new Date().toISOString()
    const assets = get().assets.map(a =>
      a.id === id ? { ...a, ...data, updatedAt: now } : a
    )
    set({ assets })
    setStorage('assets', assets)

    if (operatorId && operatorName && oldAsset) {
      const changedFields: string[] = []
      const fieldLabels: Record<string, string> = {
        name: '名称', code: '编号', purchaseDate: '购买日期', price: '价格',
        location: '存放地点', departmentId: '部门', categoryId: '类别',
        custodian: '保管人', specModel: '规格型号', description: '描述'
      }
      Object.keys(data).forEach(key => {
        if (data[key as keyof typeof data] !== oldAsset[key as keyof typeof oldAsset]) {
          changedFields.push(fieldLabels[key] || key)
        }
      })
      if (changedFields.length > 0) {
        useTimelineStore.getState().addEvent({
          assetId: id,
          type: 'EDIT',
          operatorId,
          operatorName,
          time: now,
          detail: `修改了${changedFields.join('、')}`
        })
      }
    }
  },

  deleteAsset: (id) => {
    const assets = get().assets.filter(a => a.id !== id)
    set({ assets })
    setStorage('assets', assets)
  },

  updateAssetStatus: (id, status, operatorId, operatorName, detail) => {
    const now = new Date().toISOString()
    const assets = get().assets.map(a =>
      a.id === id ? { ...a, status, updatedAt: now } : a
    )
    set({ assets })
    setStorage('assets', assets)

    if (operatorId && operatorName) {
      const asset = assets.find(a => a.id === id)
      const statusText: Record<string, string> = {
        IN_STOCK: '在库', IN_USE: '使用中', REPAIRING: '维修中',
        SCRAPPED: '已报废', RESERVED: '已预留'
      }
      useTimelineStore.getState().addEvent({
        assetId: id,
        type: 'STATUS_CHANGE',
        operatorId,
        operatorName,
        time: now,
        detail: detail || `资产状态变更为「${statusText[status] || status}」`,
        relatedId: asset?.currentRequisitionId
      })
    }
  },

  getAssetById: (id) => get().assets.find(a => a.id === id),

  getAssetsInStock: () => get().assets.filter(a => a.status === 'IN_STOCK'),

  getAssetsByDepartment: (deptId) => get().assets.filter(a => a.departmentId === deptId),

  getAssetsByCategory: (catId) => get().assets.filter(a => a.categoryId === catId),

  searchAssets: (query) => {
    let result = [...get().assets]
    if (query.keyword) {
      const kw = query.keyword.toLowerCase()
      result = result.filter(a =>
        a.name.toLowerCase().includes(kw) ||
        a.code.toLowerCase().includes(kw) ||
        a.custodian.toLowerCase().includes(kw) ||
        a.specModel.toLowerCase().includes(kw)
      )
    }
    if (query.status) result = result.filter(a => a.status === query.status)
    if (query.departmentId) result = result.filter(a => a.departmentId === query.departmentId)
    if (query.categoryId) result = result.filter(a => a.categoryId === query.categoryId)
    return result
  },

  getStatistics: () => {
    const assets = get().assets
    return {
      totalCount: assets.length,
      totalValue: assets.reduce((sum, a) => sum + a.price, 0),
      inStockCount: assets.filter(a => a.status === 'IN_STOCK').length,
      inUseCount: assets.filter(a => a.status === 'IN_USE').length,
      repairingCount: assets.filter(a => a.status === 'REPAIRING').length,
      scrappedCount: assets.filter(a => a.status === 'SCRAPPED').length,
      reservedCount: assets.filter(a => a.status === 'RESERVED').length
    }
  }
}))
