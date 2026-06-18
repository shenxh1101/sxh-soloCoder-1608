export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2
  }).format(value)
}

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

export const formatDateTime = (dateStr: string): string => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export const getAssetStatusText = (status: string): string => {
  const map: Record<string, string> = {
    IN_STOCK: '在库',
    IN_USE: '使用中',
    REPAIRING: '维修中',
    SCRAPPED: '已报废',
    RESERVED: '已预留'
  }
  return map[status] || status
}

export const getAssetStatusColor = (status: string): string => {
  const map: Record<string, string> = {
    IN_STOCK: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    IN_USE: 'bg-blue-100 text-blue-700 border-blue-200',
    REPAIRING: 'bg-amber-100 text-amber-700 border-amber-200',
    SCRAPPED: 'bg-gray-100 text-gray-600 border-gray-200',
    RESERVED: 'bg-violet-100 text-violet-700 border-violet-200'
  }
  return map[status] || 'bg-gray-100 text-gray-600'
}

export const getRequisitionStatusText = (status: string): string => {
  const map: Record<string, string> = {
    PENDING: '待审批',
    APPROVED: '已通过',
    REJECTED: '已驳回',
    RETURNED: '已归还'
  }
  return map[status] || status
}

export const getRequisitionStatusColor = (status: string): string => {
  const map: Record<string, string> = {
    PENDING: 'bg-amber-100 text-amber-700 border-amber-200',
    APPROVED: 'bg-blue-100 text-blue-700 border-blue-200',
    REJECTED: 'bg-red-100 text-red-700 border-red-200',
    RETURNED: 'bg-emerald-100 text-emerald-700 border-emerald-200'
  }
  return map[status] || 'bg-gray-100 text-gray-600'
}

export const getInventoryStatusText = (status: string): string => {
  const map: Record<string, string> = {
    DRAFT: '草稿',
    IN_PROGRESS: '进行中',
    COMPLETED: '已完成',
    CANCELLED: '已取消'
  }
  return map[status] || status
}

export const getInventoryStatusColor = (status: string): string => {
  const map: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-600 border-gray-200',
    IN_PROGRESS: 'bg-blue-100 text-blue-700 border-blue-200',
    COMPLETED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    CANCELLED: 'bg-red-100 text-red-700 border-red-200'
  }
  return map[status] || 'bg-gray-100 text-gray-600'
}

export const getRoleText = (role: string): string => {
  const map: Record<string, string> = {
    EMPLOYEE: '普通员工',
    MANAGER: '部门主管',
    ADMIN: '资产管理员',
    SYSTEM_ADMIN: '系统管理员'
  }
  return map[role] || role
}

export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}
