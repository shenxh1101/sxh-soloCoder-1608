import { useState, useMemo } from 'react'
import {
  FileSpreadsheet, Download, Calendar, Package, ClipboardCheck,
  ClipboardList, ChevronRight
} from 'lucide-react'
import { useAssetStore } from '../store/useAssetStore'
import { useRequisitionStore } from '../store/useRequisitionStore'
import { useInventoryStore } from '../store/useInventoryStore'
import { exportAssetsToExcel, exportRequisitionsToExcel, exportInventoryToExcel } from '../utils/export'
import { formatDate, formatCurrency } from '../utils/format'
import StatusBadge from '../components/StatusBadge'

type BadgeCell = { type: 'badge'; text: string; variant: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }
type TableCell = string | BadgeCell

export default function ExportCenter() {
  const assets = useAssetStore(s => s.assets)
  const departments = useAssetStore(s => s.departments)
  const categories = useAssetStore(s => s.categories)
  const users = useAssetStore(s => s.users)
  const requisitions = useRequisitionStore(s => s.requisitions)
  const tasks = useInventoryStore(s => s.tasks)
  const items = useInventoryStore(s => s.items)

  const [activeTab, setActiveTab] = useState<'assets' | 'requisitions' | 'inventory'>('assets')
  const [deptFilter, setDeptFilter] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [reqStatusFilter, setReqStatusFilter] = useState('')
  const [selectedInvTask, setSelectedInvTask] = useState('')
  const [exporting, setExporting] = useState(false)

  const assetPreview = useMemo(() => {
    let result = [...assets]
    if (deptFilter) result = result.filter(a => a.departmentId === deptFilter)
    if (catFilter) result = result.filter(a => a.categoryId === catFilter)
    if (statusFilter) result = result.filter(a => a.status === statusFilter)
    if (dateFrom) result = result.filter(a => a.purchaseDate >= dateFrom)
    if (dateTo) result = result.filter(a => a.purchaseDate <= dateTo)
    return result
  }, [assets, deptFilter, catFilter, statusFilter, dateFrom, dateTo])

  const reqPreview = useMemo(() => {
    const enriched = requisitions.map(r => ({
      ...r,
      asset: assets.find(a => a.id === r.assetId),
      applicant: users.find(u => u.id === r.applicantId)
    }))
    let result = enriched
    if (reqStatusFilter) result = result.filter(r => r.status === reqStatusFilter)
    if (dateFrom) result = result.filter(r => r.applyTime >= dateFrom)
    if (dateTo) result = result.filter(r => r.applyTime <= `${dateTo}T23:59:59`)
    return result
  }, [requisitions, assets, users, reqStatusFilter, dateFrom, dateTo])

  const selectedTask = useMemo(() => tasks.find(t => t.id === selectedInvTask), [tasks, selectedInvTask])
  const invItemsPreview = useMemo(
    () => {
      if (!selectedInvTask) return []
      return items.filter(i => i.taskId === selectedInvTask).map(i => ({
        ...i,
        asset: assets.find(a => a.id === i.assetId),
        inventoryClerk: users.find(u => u.id === selectedTask?.inventoryClerk)
      }))
    },
    [selectedInvTask, items, assets, users, selectedTask]
  )

  const handleExportAssets = async () => {
    if (assetPreview.length === 0) return
    setExporting(true)
    await exportAssetsToExcel(assetPreview, departments, categories, requisitions, users, `资产台账_${new Date().toLocaleDateString('zh-CN')}.xlsx`)
    setExporting(false)
  }

  const handleExportRequisitions = async () => {
    if (reqPreview.length === 0) return
    setExporting(true)
    await exportRequisitionsToExcel(reqPreview, `领用记录_${new Date().toLocaleDateString('zh-CN')}.xlsx`)
    setExporting(false)
  }

  const handleExportInventory = async () => {
    if (!selectedTask || invItemsPreview.length === 0) return
    setExporting(true)
    await exportInventoryToExcel(selectedTask, invItemsPreview, departments, categories, users, `盘点报告_${selectedTask.taskName}.xlsx`)
    setExporting(false)
  }

  const tabs = [
    { key: 'assets' as const, label: '资产台账', icon: Package, color: 'blue' },
    { key: 'requisitions' as const, label: '领用记录', icon: ClipboardList, color: 'violet' },
    { key: 'inventory' as const, label: '盘点报告', icon: ClipboardCheck, color: 'emerald' }
  ]

  const btnColors: Record<string, string> = {
    blue: 'from-blue-600 to-blue-700 hover:shadow-blue-500/30',
    violet: 'from-violet-600 to-violet-700 hover:shadow-violet-500/30',
    emerald: 'from-emerald-600 to-teal-600 hover:shadow-emerald-500/30'
  }

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-blue-600 via-violet-600 to-purple-600 rounded-2xl p-6 text-white shadow-xl shadow-violet-500/20 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-16 -bottom-16 w-56 h-56 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
            <FileSpreadsheet size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-bold mb-1">导出中心</h2>
            <p className="text-sm text-white/80">选择数据范围，一键导出Excel报表</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
        <div className="border-b border-slate-100 px-4">
          <nav className="flex gap-1 py-2">
            {tabs.map(tab => {
              const Icon = tab.icon
              const active = activeTab === tab.key
              const activeClasses: Record<string, string> = {
                blue: 'bg-blue-50 text-blue-700',
                violet: 'bg-violet-50 text-violet-700',
                emerald: 'bg-emerald-50 text-emerald-700'
              }
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    active ? `${activeClasses[tab.color]} shadow-sm` : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                  }`}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="p-5 space-y-5">
          {activeTab === 'assets' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
                  className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none">
                  <option value="">全部部门</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <select value={catFilter} onChange={e => setCatFilter(e.target.value)}
                  className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none">
                  <option value="">全部类别</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                  className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none">
                  <option value="">全部状态</option>
                  <option value="IN_STOCK">在库</option>
                  <option value="RESERVED">已预留</option>
                  <option value="IN_USE">使用中</option>
                  <option value="REPAIRING">维修中</option>
                  <option value="SCRAPPED">已报废</option>
                </select>
                <div className="relative">
                  <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none" />
                </div>
                <div className="relative">
                  <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none" />
                </div>
              </div>

              <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-5 rounded-2xl ${
                assetPreview.length > 0 ? 'bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-100' : 'bg-slate-50 border border-slate-100'
              }`}>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 mb-1">资产台账预览</h3>
                  <p className="text-xs text-slate-500">
                    共 <span className="font-bold text-blue-600">{assetPreview.length}</span> 条记录
                    {assetPreview.length > 0 && (
                      <> · 总价值：<span className="font-bold text-slate-700">{formatCurrency(assetPreview.reduce((s, a) => s + a.price, 0))}</span></>
                    )}
                  </p>
                </div>
                <button onClick={handleExportAssets} disabled={assetPreview.length === 0 || exporting}
                  className={`flex items-center gap-2 px-5 py-2.5 text-sm rounded-xl bg-gradient-to-r ${btnColors.blue} text-white font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed`}>
                  <Download size={16} /> {exporting ? '导出中...' : '导出资产台账'}
                </button>
              </div>

              <DataPreviewTable
                columns={['资产编号', '资产名称', '类别', '部门', '价格', '状态']}
                rows={assetPreview.slice(0, 8).map(a => ([
                  a.code, a.name,
                  categories.find(c => c.id === a.categoryId)?.name || '-',
                  departments.find(d => d.id === a.departmentId)?.name || '-',
                  formatCurrency(a.price),
                  { type: 'badge',
                    text: a.status === 'IN_STOCK' ? '在库' : a.status === 'RESERVED' ? '已预留' : a.status === 'IN_USE' ? '使用中' : a.status === 'REPAIRING' ? '维修中' : '已报废',
                    variant: a.status === 'IN_STOCK' ? 'success' : a.status === 'RESERVED' ? 'neutral' : a.status === 'IN_USE' ? 'info' : a.status === 'REPAIRING' ? 'warning' : 'neutral' as const }
                ]))}
                total={assetPreview.length}
              />
            </>
          )}

          {activeTab === 'requisitions' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <select value={reqStatusFilter} onChange={e => setReqStatusFilter(e.target.value)}
                  className="px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none">
                  <option value="">全部状态</option>
                  <option value="PENDING">待审批</option>
                  <option value="APPROVED">已通过</option>
                  <option value="REJECTED">已驳回</option>
                  <option value="RETURNED">已归还</option>
                </select>
                <div className="relative">
                  <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none" />
                </div>
                <div className="relative">
                  <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none" />
                </div>
              </div>

              <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-5 rounded-2xl ${
                reqPreview.length > 0 ? 'bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-100' : 'bg-slate-50 border border-slate-100'
              }`}>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 mb-1">领用记录预览</h3>
                  <p className="text-xs text-slate-500">
                    共 <span className="font-bold text-violet-600">{reqPreview.length}</span> 条记录
                    {reqPreview.length > 0 && (
                      <> · 通过：{reqPreview.filter(r => r.status === 'APPROVED').length} · 归还：{reqPreview.filter(r => r.status === 'RETURNED').length}</>
                    )}
                  </p>
                </div>
                <button onClick={handleExportRequisitions} disabled={reqPreview.length === 0 || exporting}
                  className={`flex items-center gap-2 px-5 py-2.5 text-sm rounded-xl bg-gradient-to-r ${btnColors.violet} text-white font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed`}>
                  <Download size={16} /> {exporting ? '导出中...' : '导出领用记录'}
                </button>
              </div>

              <DataPreviewTable
                columns={['资产名称', '申请人', '用途', '申请时间', '预计归还', '状态']}
                rows={reqPreview.slice(0, 8).map(r => ([
                  r.asset?.name || '-',
                  r.applicant?.name || '-',
                  r.purpose.length > 15 ? r.purpose.slice(0, 15) + '…' : r.purpose,
                  formatDate(r.applyTime), formatDate(r.expectedReturnDate),
                  { type: 'badge',
                    text: r.status === 'PENDING' ? '待审批' : r.status === 'APPROVED' ? '已通过' : r.status === 'REJECTED' ? '已驳回' : '已归还',
                    variant: r.status === 'RETURNED' ? 'success' : r.status === 'APPROVED' ? 'info' : r.status === 'PENDING' ? 'warning' : 'danger' as const }
                ]))}
                total={reqPreview.length}
              />
            </>
          )}

          {activeTab === 'inventory' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">选择盘点任务 <span className="text-red-500">*</span></label>
                <select value={selectedInvTask} onChange={e => setSelectedInvTask(e.target.value)}
                  className="w-full max-w-xl px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-white focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none">
                  <option value="">请选择要导出的盘点任务...</option>
                  {tasks.map(t => (
                    <option key={t.id} value={t.id}>
                      [{t.status === 'COMPLETED' ? '已完成' : t.status === 'IN_PROGRESS' ? '进行中' : t.status === 'DRAFT' ? '草稿' : '已取消'}] {t.taskName}（{formatDate(t.createdAt)}）
                    </option>
                  ))}
                </select>
              </div>

              {selectedTask && (
                <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100">
                  <div className="text-xs text-emerald-600 mb-1.5 font-medium">已选盘点任务</div>
                  <div className="text-sm font-semibold text-emerald-800 mb-2">{selectedTask.taskName}</div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div><span className="text-emerald-600">盘点项：</span><span className="font-semibold">{invItemsPreview.length}项</span></div>
                    <div><span className="text-emerald-600">已盘：</span><span className="font-semibold text-emerald-700">{invItemsPreview.filter(i => i.status === 'CHECKED').length}项</span></div>
                    <div><span className="text-emerald-600">创建时间：</span><span>{formatDate(selectedTask.createdAt)}</span></div>
                    <div><span className="text-emerald-600">状态：</span>
                      <StatusBadge variant={selectedTask.status === 'COMPLETED' ? 'success' : selectedTask.status === 'IN_PROGRESS' ? 'info' : selectedTask.status === 'DRAFT' ? 'neutral' : 'danger'}>
                        {selectedTask.status === 'COMPLETED' ? '已完成' : selectedTask.status === 'IN_PROGRESS' ? '进行中' : selectedTask.status === 'DRAFT' ? '草稿' : '已取消'}
                      </StatusBadge>
                    </div>
                  </div>
                </div>
              )}

              <div className={`flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-5 rounded-2xl ${
                selectedTask && invItemsPreview.length > 0 ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100' : 'bg-slate-50 border border-slate-100'
              }`}>
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 mb-1">盘点报告预览</h3>
                  <p className="text-xs text-slate-500">
                    {selectedTask
                      ? `共 <span class="font-bold text-emerald-600">${invItemsPreview.length}</span> 项盘点记录`
                      : '请先选择盘点任务'}
                  </p>
                </div>
                <button onClick={handleExportInventory}
                  disabled={!selectedTask || invItemsPreview.length === 0 || exporting}
                  className={`flex items-center gap-2 px-5 py-2.5 text-sm rounded-xl bg-gradient-to-r ${btnColors.emerald} text-white font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed`}>
                  <Download size={16} /> {exporting ? '导出中...' : '导出盘点报告'}
                </button>
              </div>

              {selectedTask && invItemsPreview.length > 0 && (
                <DataPreviewTable
                  columns={['资产编号', '资产名称', '账面数量', '实盘数量', '差异', '盘点状态']}
                  rows={invItemsPreview.slice(0, 8).map(i => {
                    const diff = (i.actualQuantity ?? 0) - i.bookQuantity
                    return [
                      i.asset?.code || '-',
                      i.asset?.name || '-',
                      i.bookQuantity.toString(),
                      i.status === 'CHECKED' ? (i.actualQuantity?.toString() || '0') : '-',
                      i.status === 'CHECKED' && diff !== 0
                        ? { type: 'badge', text: diff > 0 ? `+${diff}` : diff.toString(), variant: diff > 0 ? 'success' : 'danger' as const }
                        : '-',
                      { type: 'badge', text: i.status === 'CHECKED' ? '已盘' : '待盘', variant: i.status === 'CHECKED' ? 'success' : 'warning' as const }
                    ]
                  })}
                  total={invItemsPreview.length}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function DataPreviewTable({ columns, rows, total }: { columns: string[]; rows: TableCell[][]; total: number }) {
  return (
    <div className="rounded-xl border border-slate-100 overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">数据预览（仅显示前 {Math.min(8, total)} 条）</span>
        {total > 8 && <span className="text-xs text-blue-600 flex items-center gap-0.5">导出全部 <ChevronRight size={12} /></span>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50/30 border-b border-slate-100">
              {columns.map((c, idx) => (
                <th key={idx} className="px-4 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.length === 0 ? (
              <tr><td colSpan={columns.length}><div className="py-10 text-center text-xs text-slate-400">暂无数据</div></td></tr>
            ) : rows.map((row, ri) => (
              <tr key={ri} className="hover:bg-slate-50/50 transition-colors">
                {row.map((cell, ci) => (
                  <td key={ci} className="px-4 py-2.5 text-xs">
                    {typeof cell === 'string' ? (
                      <span className="text-slate-600">{cell}</span>
                    ) : (
                      <StatusBadge variant={cell.variant}>{cell.text}</StatusBadge>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
