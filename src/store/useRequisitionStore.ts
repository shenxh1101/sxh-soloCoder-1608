import { create } from 'zustand'
import type { Requisition, RequisitionFormData, Asset, User } from '../types'
import { mockRequisitions } from '../data/mockData'
import { getStorage, setStorage } from '../utils/storage'
import { generateId } from '../utils/format'
import { useAssetStore } from './useAssetStore'
import { useTimelineStore } from './useTimelineStore'

interface RequisitionState {
  requisitions: Requisition[]
  initData: () => void
  addRequisition: (data: RequisitionFormData, applicantId: string) => Requisition | null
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
    const { assets, users } = useAssetStore.getState()
    const asset = assets.find(a => a.id === data.assetId)
    if (!asset) return null

    if (asset.status !== 'IN_STOCK') return null

    const pendingForAsset = get().requisitions.some(
      r => r.assetId === data.assetId && r.status === 'PENDING'
    )
    if (pendingForAsset) return null

    const approvedForAsset = get().requisitions.some(
      r => r.assetId === data.assetId && r.status === 'APPROVED'
    )
    if (approvedForAsset) return null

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

    const assetStore = useAssetStore.getState()
    assetStore.updateAssetStatus(
      data.assetId,
      'RESERVED',
      applicantId,
      users.find(u => u.id === applicantId)?.name || '',
      `资产被预留，等待领用审批（申请单：${newReq.id}）`
    )

    const updatedAssets = useAssetStore.getState().assets.map(a =>
      a.id === data.assetId ? { ...a, currentRequisitionId: newReq.id } : a
    )
    useAssetStore.setState({ assets: updatedAssets })
    setStorage('assets', updatedAssets)

    const applicant = users.find(u => u.id === applicantId)
    useTimelineStore.getState().addEvent({
      assetId: data.assetId,
      type: 'APPLY',
      operatorId: applicantId,
      operatorName: applicant?.name || '',
      time: now,
      detail: `提交领用申请（用途：${data.purpose}）`,
      relatedId: newReq.id
    })

    return newReq
  },

  approveRequisition: (id, approverId) => {
    const { users } = useAssetStore.getState()
    const req = get().requisitions.find(r => r.id === id)
    if (!req) return

    const now = new Date().toISOString()
    const requisitions = get().requisitions.map(r =>
      r.id === id
        ? { ...r, status: 'APPROVED' as const, approverId, approveTime: now }
        : r
    )
    set({ requisitions })
    setStorage('requisitions', requisitions)

    const assetStore = useAssetStore.getState()
    const approver = users.find(u => u.id === approverId)
    const applicant = users.find(u => u.id === req.applicantId)

    assetStore.updateAssetStatus(
      req.assetId,
      'IN_USE',
      approverId,
      approver?.name || '',
      `领用审批通过，领用人：${applicant?.name || ''}`
    )

    useTimelineStore.getState().addEvent({
      assetId: req.assetId,
      type: 'APPROVE',
      operatorId: approverId,
      operatorName: approver?.name || '',
      time: now,
      detail: `审批通过领用申请，领用人：${applicant?.name || ''}`,
      relatedId: id
    })
  },

  rejectRequisition: (id, approverId, reason) => {
    const { users, assets } = useAssetStore.getState()
    const req = get().requisitions.find(r => r.id === id)
    if (!req) return

    const now = new Date().toISOString()
    const requisitions = get().requisitions.map(r =>
      r.id === id
        ? {
            ...r,
            status: 'REJECTED' as const,
            approverId,
            approveTime: now,
            rejectReason: reason
          }
        : r
    )
    set({ requisitions })
    setStorage('requisitions', requisitions)

    const assetStore = useAssetStore.getState()
    const approver = users.find(u => u.id === approverId)

    const currentAsset = assetStore.assets.find(a => a.id === req.assetId)
    if (currentAsset && currentAsset.status === 'RESERVED') {
      assetStore.updateAssetStatus(
        req.assetId,
        'IN_STOCK',
        approverId,
        approver?.name || '',
        `领用申请被驳回，资产恢复在库（原因：${reason}）`
      )

      const updatedAssets = assetStore.assets.map(a =>
        a.id === req.assetId ? { ...a, currentRequisitionId: undefined } : a
      )
      useAssetStore.setState({ assets: updatedAssets })
      setStorage('assets', updatedAssets)
    }

    useTimelineStore.getState().addEvent({
      assetId: req.assetId,
      type: 'REJECT',
      operatorId: approverId,
      operatorName: approver?.name || '',
      time: now,
      detail: `领用申请被驳回（原因：${reason}）`,
      relatedId: id
    })
  },

  returnRequisition: (id, remark) => {
    const { users } = useAssetStore.getState()
    const req = get().requisitions.find(r => r.id === id)
    if (!req) return

    const now = new Date().toISOString()
    const requisitions = get().requisitions.map(r =>
      r.id === id
        ? { ...r, status: 'RETURNED' as const, actualReturnDate: now, returnRemark: remark }
        : r
    )
    set({ requisitions })
    setStorage('requisitions', requisitions)

    const assetStore = useAssetStore.getState()
    const applicant = users.find(u => u.id === req.applicantId)

    assetStore.updateAssetStatus(
      req.assetId,
      'IN_STOCK',
      req.applicantId,
      applicant?.name || '',
      `资产归还${remark ? '（' + remark + '）' : ''}`
    )

    const updatedAssets = useAssetStore.getState().assets.map(a =>
      a.id === req.assetId ? { ...a, currentRequisitionId: undefined } : a
    )
    useAssetStore.setState({ assets: updatedAssets })
    setStorage('assets', updatedAssets)

    useTimelineStore.getState().addEvent({
      assetId: req.assetId,
      type: 'RETURN',
      operatorId: req.applicantId,
      operatorName: applicant?.name || '',
      time: now,
      detail: `资产归还${remark ? '，备注：' + remark : ''}`,
      relatedId: id
    })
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
