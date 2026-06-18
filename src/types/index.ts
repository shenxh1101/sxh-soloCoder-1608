export type AssetStatus = 'IN_STOCK' | 'IN_USE' | 'REPAIRING' | 'SCRAPPED' | 'RESERVED'

export type RequisitionStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED'

export type InventoryStatus = 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

export type UserRole = 'EMPLOYEE' | 'MANAGER' | 'ADMIN' | 'SYSTEM_ADMIN'

export interface TimelineEvent {
  id: string
  assetId: string
  type: 'REGISTER' | 'EDIT' | 'APPLY' | 'APPROVE' | 'REJECT' | 'RETURN' | 'INVENTORY_DIFF' | 'STATUS_CHANGE'
  operatorId: string
  operatorName: string
  time: string
  detail: string
  relatedId?: string
}

export interface Department {
  id: string
  name: string
  manager: string
}

export interface Category {
  id: string
  name: string
  description: string
}

export interface User {
  id: string
  name: string
  departmentId: string
  role: UserRole
  email: string
  phone: string
}

export interface Asset {
  id: string
  name: string
  code: string
  purchaseDate: string
  price: number
  location: string
  departmentId: string
  categoryId: string
  custodian: string
  status: AssetStatus
  specModel: string
  description: string
  createdAt: string
  updatedAt: string
  currentRequisitionId?: string
}

export interface Requisition {
  id: string
  assetId: string
  applicantId: string
  approverId?: string
  purpose: string
  expectedReturnDate: string
  status: RequisitionStatus
  applyTime: string
  approveTime?: string
  actualReturnDate?: string
  rejectReason?: string
  returnRemark?: string
}

export interface InventoryTask {
  id: string
  taskName: string
  scopeType: 'DEPARTMENT' | 'CATEGORY'
  scopeValue: string
  createdBy: string
  inventoryClerk: string
  deadline: string
  status: InventoryStatus
  createdAt: string
  completedAt?: string
}

export interface InventoryItem {
  id: string
  taskId: string
  assetId: string
  bookQuantity: number
  actualQuantity?: number
  differenceReason?: string
  status: 'PENDING' | 'CHECKED'
}

export interface AssetFormData {
  name: string
  code: string
  purchaseDate: string
  price: number
  location: string
  departmentId: string
  categoryId: string
  custodian: string
  specModel: string
  description: string
}

export interface InventoryTaskFormData {
  taskName: string
  scopeType: 'DEPARTMENT' | 'CATEGORY'
  scopeValue: string
  inventoryClerk: string
  deadline: string
}

export interface RequisitionFormData {
  assetId: string
  purpose: string
  expectedReturnDate: string
}
