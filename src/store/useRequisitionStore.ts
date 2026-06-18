import { create } from 'zustand'
import type { Requisition, RequisitionFormData, Asset, User } from '../types'
import { mockRequisitions } from '../data/mockData'
import { getStorage, setStorage } from '../utils/storage'
import { generateId } from '../utils/format'
import { useAssetStore } from './useAssetStore'

interface RequisitionState {
  requisitions: Requisition[]
  initData: () => void
  addRequisition: (data: RequisitionFormData, applicantId: string) => Requisition
  approveRequisition: (id: string, approverId: string) => void
  rejectRequisition: (id: string, approverId: string, reason: string) => void
  returnRequisition: (id: string, remark: string) => void
  getRequisitionsByApplicant: (applicantId: string) => Requisition[]
  getPendingApprovals: (departmentId?: string) => Requisition[]
  getRequisitionById: (id: string) => Requisition | undefined
  searchRequisitions: (query: {
    status?: string
    assetId?: string
    applicantId?: string
  }) => Requisition[]
  getEnrichedRequisitions: () => (Requisition & { asset?: Asset; applicant?: User; approver?: User })[]
  getPendingCount: () => number
}

export const useRequisitionStore = create<RequisitionState>((set, get) => ({
  requisitions: [],

  initData: () => {
    const stored = getStorage<Requisition[]>('requisitions', null)
    set({ requisitions: stored || mockRequisitions })
    if (!stored) setStorage('requisitions', mockRequisitions)
  },

  addRequisition: (data, applicantId) => {
    const now = new Date().toISOString()
    const newReq: Requisition = {
      ...data,
      id: 'req_' + generateId(),
      applicantId,
      status: 'PENDING',
      applyTime: now
    }
    const requisitions = [...get().requisitions, newReq]
    set({ requisitions })
    setStorage('requisitions', requisitions)
    return newReq
  },

  approveRequisition: (id, approverId) => {
    const requisitions = get().requisitions.map(r =>
      r.id === id
        ? { ...r, status: 'APPROVED' as const, approverId, approveTime: new Date().toISOString() }
        : r
    )
    set({ requisitions })
    setStorage('requisitions', requisitions)
    const req = get().requisitions.find(r => r.id === id)
    if (req) {
      useAssetStore.getState().updateAssetStatus(req.assetId, 'IN_USE')
    }
  },

  rejectRequisition: (id, approverId, reason) => {
    const requisitions = get().requisitions.map(r =>
      r.id === id
        ? {
            ...r,
            status: 'REJECTED' as const,
            approverId,
            approveTime: new Date().toISOString(),
            rejectReason: reason
          }
        : r
    )
    set({ requisitions })
    setStorage('requisitions', requisitions)
  },

  returnRequisition: (id, remark) => {
    const now = new Date().toISOString()
    const requisitions = get().requisitions.map(r =>
      r.id === id
        ? { ...r, status: 'RETURNED' as const, actualReturnDate: now, returnRemark: remark }
        : r
    )
    set({ requisitions })
    setStorage('requisitions', requisitions)
    const req = get().requisitions.find(r => r.id === id)
    if (req) {
      useAssetStore.getState().updateAssetStatus(req.assetId, 'IN_STOCK')
    }
  },

  getRequisitionsByApplicant: (applicantId) =>
    get().requisitions.filter(r => r.applicantId === applicantId),

  getPendingApprovals: (departmentId) => {
    const { users } = useAssetStore.getState()
    if (!departmentId) {
      return get().requisitions.filter(r => r.status === 'PENDING')
    }
    const deptUserIds = users
      .filter(u => u.departmentId === departmentId)
      .map(u => u.id)
    return get().requisitions.filter(
      r => r.status === 'PENDING' && deptUserIds.includes(r.applicantId)
    )
  },

  getRequisitionById: (id) => get().requisitions.find(r => r.id === id),

  searchRequisitions: (query) => {
    let result = [...get().requisitions]
    if (query.status) result = result.filter(r => r.status === query.status)
    if (query.assetId) result = result.filter(r => r.assetId === query.assetId)
    if (query.applicantId) result = result.filter(r => r.applicantId === query.applicantId)
    return result.sort((a, b) => new Date(b.applyTime).getTime() - new Date(a.applyTime).getTime())
  },

  getEnrichedRequisitions: () => {
    const { assets, users } = useAssetStore.getState()
    return get().requisitions.map(r => ({
      ...r,
      asset: assets.find(a => a.id === r.assetId),
      applicant: users.find(u => u.id === r.applicantId),
      approver: r.approverId ? users.find(u => u.id === r.approverId) : undefined
    }))
  },

  getPendingCount: () => get().requisitions.filter(r => r.status === 'PENDING').length
}))
