import { create } from 'zustand'
import type {
  Asset, AssetFormData, Department, Category, User
} from '../types'
import {
  mockAssets, mockDepartments, mockCategories, mockUsers
} from '../data/mockData'
import { getStorage, setStorage } from '../utils/storage'
import { generateId } from '../utils/format'

interface AssetState {
  assets: Asset[]
  departments: Department[]
  categories: Category[]
  users: User[]
  initData: () => void
  addAsset: (data: AssetFormData) => Asset
  updateAsset: (id: string, data: Partial<AssetFormData>) => void
  deleteAsset: (id: string) => void
  updateAssetStatus: (id: string, status: Asset['status']) => void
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

  addAsset: (data) => {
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
    return newAsset
  },

  updateAsset: (id, data) => {
    const assets = get().assets.map(a =>
      a.id === id ? { ...a, ...data, updatedAt: new Date().toISOString() } : a
    )
    set({ assets })
    setStorage('assets', assets)
  },

  deleteAsset: (id) => {
    const assets = get().assets.filter(a => a.id !== id)
    set({ assets })
    setStorage('assets', assets)
  },

  updateAssetStatus: (id, status) => {
    const assets = get().assets.map(a =>
      a.id === id ? { ...a, status, updatedAt: new Date().toISOString() } : a
    )
    set({ assets })
    setStorage('assets', assets)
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
      scrappedCount: assets.filter(a => a.status === 'SCRAPPED').length
    }
  }
}))
