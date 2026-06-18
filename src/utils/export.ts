import ExcelJS from 'exceljs'
import type { Asset, Requisition, InventoryTask, InventoryItem, Department, Category, User } from '../types'
import {
  formatCurrency, formatDate, formatDateTime,
  getAssetStatusText, getRequisitionStatusText, getInventoryStatusText
} from './format'

export const exportAssetsToExcel = async (
  assets: Asset[],
  departments: Department[],
  categories: Category[],
  requisitions?: Requisition[],
  users?: User[],
  filename: string = '固定资产台账.xlsx'
) => {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('资产台账')

  worksheet.columns = [
    { header: '序号', key: 'index', width: 8 },
    { header: '资产编号', key: 'code', width: 20 },
    { header: '资产名称', key: 'name', width: 30 },
    { header: '规格型号', key: 'specModel', width: 20 },
    { header: '资产类别', key: 'category', width: 15 },
    { header: '使用部门', key: 'department', width: 15 },
    { header: '保管人', key: 'custodian', width: 12 },
    { header: '存放地点', key: 'location', width: 20 },
    { header: '购买日期', key: 'purchaseDate', width: 15 },
    { header: '价格(元)', key: 'price', width: 15 },
    { header: '状态', key: 'status', width: 12 },
    { header: '领用人', key: 'currentUser', width: 12 },
    { header: '备注', key: 'description', width: 30 }
  ]

  worksheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
  worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } }
  worksheet.getRow(1).alignment = { horizontal: 'center', vertical: 'middle' }

  const deptMap = new Map(departments.map(d => [d.id, d.name]))
  const catMap = new Map(categories.map(c => [c.id, c.name]))

  const currentUserMap = new Map<string, string>()
  if (requisitions && users) {
    requisitions.forEach(r => {
      if (r.status === 'APPROVED' && !currentUserMap.has(r.assetId)) {
        const user = users.find(u => u.id === r.applicantId)
        currentUserMap.set(r.assetId, user?.name || '-')
      }
    })
  }

  assets.forEach((asset, index) => {
    worksheet.addRow({
      index: index + 1,
      code: asset.code,
      name: asset.name,
      specModel: asset.specModel,
      category: catMap.get(asset.categoryId) || '-',
      department: deptMap.get(asset.departmentId) || '-',
      custodian: asset.custodian,
      location: asset.location,
      purchaseDate: formatDate(asset.purchaseDate),
      price: asset.price,
      status: getAssetStatusText(asset.status),
      currentUser: asset.status === 'IN_USE' || asset.status === 'RESERVED' ? (currentUserMap.get(asset.id) || '-') : '-',
      description: asset.description
    })
  })

  worksheet.getColumn('price').numFmt = '#,##0.00'
  worksheet.eachRow((row, rowNumber) => {
    row.alignment = { vertical: 'middle', wrapText: true }
    if (rowNumber > 1) {
      row.getCell('price').alignment = { horizontal: 'right', vertical: 'middle' }
    }
    if (rowNumber > 1 && rowNumber % 2 === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
    }
  })

  worksheet.addRow([])
  const totalRow = worksheet.addRow({
    name: '合计',
    price: assets.reduce((sum, a) => sum + a.price, 0)
  })
  totalRow.getCell('name').font = { bold: true }
  totalRow.getCell('price').font = { bold: true }
  totalRow.getCell('price').numFmt = '#,##0.00'
  totalRow.getCell('price').alignment = { horizontal: 'right' }

  const buffer = await workbook.xlsx.writeBuffer()
  downloadFile(buffer, filename)
}

export const exportInventoryToExcel = async (
  task: InventoryTask,
  items: (InventoryItem & { asset?: Asset })[],
  departments: Department[],
  categories: Category[],
  users: User[],
  filename: string
) => {
  const workbook = new ExcelJS.Workbook()

  const summarySheet = workbook.addWorksheet('盘点汇总')
  summarySheet.columns = [
    { header: '项目', key: 'label', width: 25 },
    { header: '内容', key: 'value', width: 50 }
  ]
  summarySheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
  summarySheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } }

  const scopeText = task.scopeType === 'DEPARTMENT'
    ? (task.scopeValue === 'all' ? '全部部门' : departments.find(d => d.id === task.scopeValue)?.name || '-')
    : categories.find(c => c.id === task.scopeValue)?.name || '-'

  const clerk = users.find(u => u.id === task.inventoryClerk)?.name || '-'
  const creator = users.find(u => u.id === task.createdBy)?.name || '-'

  const checkedItems = items.filter(i => i.status === 'CHECKED')
  const totalBookQty = items.reduce((sum, i) => sum + i.bookQuantity, 0)
  const totalActualQty = checkedItems.reduce((sum, i) => sum + (i.actualQuantity || 0), 0)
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

  const summaryData = [
    { label: '盘点任务名称', value: task.taskName },
    { label: '盘点范围', value: `${task.scopeType === 'DEPARTMENT' ? '按部门' : '按类别'} - ${scopeText}` },
    { label: '盘点人', value: clerk },
    { label: '创建人', value: creator },
    { label: '截止日期', value: formatDate(task.deadline) },
    { label: '任务状态', value: getInventoryStatusText(task.status) },
    { label: '创建时间', value: formatDateTime(task.createdAt) },
    { label: '完成时间', value: task.completedAt ? formatDateTime(task.completedAt) : '-' },
    { label: '----------', value: '----------' },
    { label: '应盘资产总数', value: items.length + ' 项' },
    { label: '已盘数量', value: checkedItems.length + ' 项' },
    { label: '待盘数量', value: (items.length - checkedItems.length) + ' 项' },
    { label: '账面总数量', value: totalBookQty },
    { label: '实盘总数量', value: totalActualQty },
    { label: '盘盈项数', value: surplusItems.length + ' 项' },
    { label: '盘亏项数', value: deficitItems.length + ' 项' },
    { label: '盘盈金额', value: formatCurrency(surplusAmount) },
    { label: '盘亏金额', value: formatCurrency(deficitAmount) }
  ]

  summaryData.forEach(item => {
    summarySheet.addRow(item)
  })
  summarySheet.eachRow((row) => {
    row.alignment = { vertical: 'middle', wrapText: true }
  })

  const detailSheet = workbook.addWorksheet('盘点明细')
  detailSheet.columns = [
    { header: '序号', key: 'index', width: 8 },
    { header: '资产编号', key: 'code', width: 20 },
    { header: '资产名称', key: 'name', width: 30 },
    { header: '规格型号', key: 'specModel', width: 20 },
    { header: '存放地点', key: 'location', width: 20 },
    { header: '账面数量', key: 'bookQty', width: 12 },
    { header: '实盘数量', key: 'actualQty', width: 12 },
    { header: '差异', key: 'diff', width: 12 },
    { header: '单价', key: 'price', width: 15 },
    { header: '差异金额', key: 'diffAmount', width: 15 },
    { header: '差异原因', key: 'reason', width: 30 },
    { header: '盘点状态', key: 'status', width: 12 }
  ]

  detailSheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
  detailSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } }
  detailSheet.getRow(1).alignment = { horizontal: 'center', vertical: 'middle' }

  const deptMap = new Map(departments.map(d => [d.id, d.name]))

  items.forEach((item, index) => {
    const asset = item.asset
    const isPending = item.status === 'PENDING'
    const diff = isPending ? 0 : (item.actualQuantity || 0) - item.bookQuantity
    const price = asset?.price || 0
    detailSheet.addRow({
      index: index + 1,
      code: asset?.code || '-',
      name: asset?.name || '-',
      specModel: asset?.specModel || '-',
      location: asset?.location || '-',
      bookQty: item.bookQuantity,
      actualQty: isPending ? '未录入' : (item.actualQuantity ?? '-'),
      diff: isPending ? '待盘' : (diff === 0 ? '-' : (diff > 0 ? `+${diff}` : diff)),
      price: price,
      diffAmount: isPending ? '-' : diff * price,
      reason: item.differenceReason || '-',
      status: item.status === 'CHECKED' ? '已盘点' : '待盘点'
    })
  })

  detailSheet.getColumn('price').numFmt = '#,##0.00'
  detailSheet.getColumn('diffAmount').numFmt = '#,##0.00'
  detailSheet.eachRow((row, rowNumber) => {
    row.alignment = { vertical: 'middle', wrapText: true }
    if (rowNumber > 1) {
      const diff = Number(row.getCell('diff').value)
      if (!isNaN(diff)) {
        if (diff > 0) {
          row.getCell('diff').font = { color: { argb: 'FF059669' } }
          row.getCell('diffAmount').font = { color: { argb: 'FF059669' } }
        } else if (diff < 0) {
          row.getCell('diff').font = { color: { argb: 'FFDC2626' } }
          row.getCell('diffAmount').font = { color: { argb: 'FFDC2626' } }
        }
      }
    }
  })

  const buffer = await workbook.xlsx.writeBuffer()
  downloadFile(buffer, filename || `盘点报告_${task.taskName}.xlsx`)
}

export const exportRequisitionsToExcel = async (
  requisitions: (Requisition & { asset?: Asset; applicant?: User; approver?: User })[],
  filename: string = '领用记录.xlsx'
) => {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('领用归还记录')

  worksheet.columns = [
    { header: '序号', key: 'index', width: 8 },
    { header: '资产编号', key: 'code', width: 20 },
    { header: '资产名称', key: 'assetName', width: 30 },
    { header: '申请人', key: 'applicant', width: 12 },
    { header: '审批人', key: 'approver', width: 12 },
    { header: '用途', key: 'purpose', width: 30 },
    { header: '申请时间', key: 'applyTime', width: 20 },
    { header: '预计归还', key: 'expectedReturn', width: 15 },
    { header: '审批状态', key: 'status', width: 12 },
    { header: '审批时间', key: 'approveTime', width: 20 },
    { header: '实际归还', key: 'actualReturn', width: 20 },
    { header: '归还备注', key: 'remark', width: 25 },
    { header: '驳回原因', key: 'rejectReason', width: 25 }
  ]

  worksheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
  worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } }
  worksheet.getRow(1).alignment = { horizontal: 'center', vertical: 'middle' }

  requisitions.forEach((req, index) => {
    worksheet.addRow({
      index: index + 1,
      code: req.asset?.code || '-',
      assetName: req.asset?.name || '-',
      applicant: req.applicant?.name || '-',
      approver: req.approver?.name || '-',
      purpose: req.purpose,
      applyTime: formatDateTime(req.applyTime),
      expectedReturn: formatDate(req.expectedReturnDate),
      status: getRequisitionStatusText(req.status),
      approveTime: req.approveTime ? formatDateTime(req.approveTime) : '-',
      actualReturn: req.actualReturnDate ? formatDateTime(req.actualReturnDate) : '-',
      remark: req.returnRemark || '-',
      rejectReason: req.rejectReason || '-'
    })
  })

  worksheet.eachRow((row, rowNumber) => {
    row.alignment = { vertical: 'middle', wrapText: true }
    if (rowNumber > 1 && rowNumber % 2 === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
    }
  })

  const buffer = await workbook.xlsx.writeBuffer()
  downloadFile(buffer, filename)
}

export const exportTrendSummaryToExcel = async (
  monthLabels: string[],
  trendData: { newCountArr: number[]; newValueArr: number[]; reqCountArr: number[] },
  options: {
    trendFilter: 'all' | 'department' | 'category'
    trendValue: string
    departments: Department[]
    categories: Category[]
  }
) => {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('月度趋势汇总')

  worksheet.columns = [
    { header: '月份', key: 'month', width: 12 },
    { header: '新增数量(项)', key: 'newCount', width: 15 },
    { header: '新增价值(元)', key: 'newValue', width: 18 },
    { header: '领用数量(项)', key: 'reqCount', width: 15 }
  ]

  worksheet.getRow(1).font = { bold: true, size: 12, color: { argb: 'FFFFFFFF' } }
  worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E40AF' } }
  worksheet.getRow(1).alignment = { horizontal: 'center', vertical: 'middle' }

  const filterLabel = options.trendFilter === 'department'
    ? (options.trendValue === 'all' ? '全部部门' : options.departments.find(d => d.id === options.trendValue)?.name || '-')
    : options.trendFilter === 'category'
      ? (options.trendValue === 'all' ? '全部类别' : options.categories.find(c => c.id === options.trendValue)?.name || '-')
      : '全部'

  const infoRow = worksheet.addRow({ month: '筛选条件', newCount: filterLabel })
  infoRow.getCell('newCount').font = { bold: true }

  worksheet.addRow([])

  const headerRow = worksheet.addRow(['月份', '新增数量(项)', '新增价值(元)', '领用数量(项)'])
  headerRow.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } }
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } }
  headerRow.alignment = { horizontal: 'center', vertical: 'middle' }

  let totalNewCount = 0
  let totalNewValue = 0
  let totalReqCount = 0

  monthLabels.forEach((month, index) => {
    const newCount = trendData.newCountArr[index]
    const newValue = trendData.newValueArr[index]
    const reqCount = trendData.reqCountArr[index]
    totalNewCount += newCount
    totalNewValue += newValue
    totalReqCount += reqCount

    const row = worksheet.addRow({
      month,
      newCount,
      newValue,
      reqCount
    })
    row.alignment = { vertical: 'middle' }
    row.getCell('newValue').alignment = { horizontal: 'right', vertical: 'middle' }
    if (index % 2 === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
    }
  })

  const totalRow = worksheet.addRow({
    month: '合计',
    newCount: totalNewCount,
    newValue: totalNewValue,
    reqCount: totalReqCount
  })
  totalRow.font = { bold: true }
  totalRow.getCell('newValue').alignment = { horizontal: 'right' }

  worksheet.getColumn('newValue').numFmt = '#,##0.00'

  const buffer = await workbook.xlsx.writeBuffer()
  downloadFile(buffer, `月度趋势汇总_${filterLabel}.xlsx`)
}

const downloadFile = (buffer: ArrayBuffer, filename: string) => {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
