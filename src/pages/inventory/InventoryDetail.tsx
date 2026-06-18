import { useState, useMemo, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  ArrowLeft, Users, Calendar, CheckCircle2, Clock,
  FileBarChart, AlertTriangle, Save, Package, MapPin,
  ChevronDown, ChevronUp, XCircle
} from 'lucide-react'
import { useInventoryStore } from '../../store/useInventoryStore'
import { useAssetStore } from '../../store/useAssetStore'
import { useSystemStore } from '../../store/useSystemStore'
import { formatCurrency, formatDate, formatDateTime } from '../../utils/format'
import StatusBadge from '../../components/StatusBadge'

export default function InventoryDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const tasks = useInventoryStore(s => s.tasks)
  const items = useInventoryStore(s => s.items)
  const updateInventoryItem = useInventoryStore(s => s.updateInventoryItem)
  const startTask = useInventoryStore(s => s.startTask)
  const completeTask = useInventoryStore(s => s.completeTask)
  const cancelTask = useInventoryStore(s => s.cancelTask)

  const assets = useAssetStore(s => s.assets)
  const departments = useAssetStore(s => s.departments)
  const categories = useAssetStore(s => s.categories)
  const users = useAssetStore(s => s.users)

  const [filterStatus, setFilterStatus] = useState<'all' | 'PENDING' | 'CHECKED'>('all')
  const [keyword, setKeyword] = useState('')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [editValues, setEditValues] = useState<Record<string, { qty: number; reason: string }>>({})

  const task = useMemo(() => (id ? tasks.find(t => t.id === id) : undefined), [id, tasks])
  const enrichedItems = useMemo(() => {
    if (!id) return []
    return items.filter(i => i.taskId === id).map(i => ({
      ...i,
      asset: assets.find(a => a.id === i.assetId)
    }))
  }, [id, items, assets])

  const deptMap = useMemo(() => new Map(departments.map(d => [d.id, d.name])), [departments])
  const catMap = useMemo(() => new Map(categories.map(c => [c.id, c.name])), [categories])
  const userMap = useMemo(() => new Map(users.map(u => [u.id, u.name])), [users])

  const filteredItems = useMemo(() => {
    let result = [...enrichedItems]
    if (filterStatus !== 'all') result = result.filter(i => i.status === filterStatus)
    if (keyword) {
      const kw = keyword.toLowerCase()
      result = result.filter(i =>
        i.asset?.name.toLowerCase().includes(kw) ||
        i.asset?.code.toLowerCase().includes(kw) ||
        i.asset?.custodian.toLowerCase().includes(kw)
      )
    }
    return result
  }, [enrichedItems, filterStatus, keyword])

  const stats = useMemo(() => {
    const total = enrichedItems.length
    const checked = enrichedItems.filter(i => i.status === 'CHECKED').length
    const surplus = enrichedItems.filter(i => (i.actualQuantity ?? 0) > i.bookQuantity).length
    const deficit = enrichedItems.filter(i => (i.actualQuantity ?? 0) < i.bookQuantity && i.status === 'CHECKED').length
    const percent = total > 0 ? Math.round(checked / total * 100) : 0
    return { total, checked, pending: total - checked, surplus, deficit, percent }
  }, [enrichedItems])

  const scopeText = useMemo(() => {
    if (!task) return '-'
    if (task.scopeValue === 'all') return '全公司'
    return task.scopeType === 'DEPARTMENT'
      ? (deptMap.get(task.scopeValue) || '-')
      : (catMap.get(task.scopeValue) || '-')
  }, [task, deptMap, catMap])

  useEffect(() => {
    if (task) {
      const initialValues: Record<string, { qty: number; reason: string }> = {}
      enrichedItems.forEach(item => {
        initialValues[item.id] = {
          qty: item.actualQuantity ?? item.bookQuantity,
          reason: item.differenceReason || ''
        }
      })
      setEditValues(initialValues)
    }
  }, [task?.id])

  if (!task) {
    return (
      <div className="max-w-xl mx-auto">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-5">
          <ArrowLeft size={16} /> 返回
        </button>
        <div className="bg-white rounded-2xl p-10 shadow-sm border border-slate-100/80 text-center text-slate-400">
          <AlertTriangle size={32} className="mx-auto mb-3 text-slate-300" />
          <p className="text-sm">盘点任务不存在或已被删除</p>
        </div>
      </div>
    )
  }

  const handleQtyChange = (itemId: string, qty: number) => {
    setEditValues(prev => ({
      ...prev,
      [itemId]: { ...(prev[itemId] || { qty: 0, reason: '' }), qty: Math.max(0, qty) }
    }))
  }

  const handleReasonChange = (itemId: string, reason: string) => {
    setEditValues(prev => ({
      ...prev,
      [itemId]: { ...(prev[itemId] || { qty: 0, reason: '' }), reason }
    }))
  }

  const handleSaveItem = (itemId: string) => {
    const val = editValues[itemId]
    if (val) {
      updateInventoryItem(itemId, val.qty, val.reason)
      setExpandedId(null)
    }
  }

  const handleComplete = () => {
    if (stats.pending > 0) {
      alert(`还有 ${stats.pending} 项未录入实盘数量，请先完成所有盘点项的录入后再完成盘点`)
      return
    }
    if (!confirm('所有盘点项已录入完毕，确认完成盘点？')) return
    const currentUserObj = users.find(u => u.id === useSystemStore.getState().currentUserId)
    const success = completeTask(task.id, currentUserObj?.id, currentUserObj?.name)
    if (!success) {
      alert('完成失败，请确保所有盘点项已录入')
    }
  }

  const invVariantMap: Record<string, 'neutral' | 'info' | 'success' | 'danger'> = {
    DRAFT: 'neutral', IN_PROGRESS: 'info', COMPLETED: 'success', CANCELLED: 'danger'
  }

  const canEdit = task.status === 'IN_PROGRESS'

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors">
          <ArrowLeft size={16} /> 返回列表
        </button>
        {task.status === 'COMPLETED' && (
          <Link to={`/inventory/${task.id}/report`} className="flex items-center gap-2 px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all">
            <FileBarChart size={16} /> 查看报表
          </Link>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-violet-50/50 via-white to-blue-50/30">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-xl font-semibold text-slate-800">{task.taskName}</h2>
                <StatusBadge variant={invVariantMap[task.status]}>
                  {task.status === 'DRAFT' ? '草稿' : task.status === 'IN_PROGRESS' ? '进行中' : task.status === 'COMPLETED' ? '已完成' : '已取消'}
                </StatusBadge>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs mt-3">
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium shrink-0">
                    {task.scopeType === 'DEPARTMENT' ? '按部门' : '按类别'}
                  </span>
                  <span className="text-slate-700 truncate">{scopeText}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Users size={11} className="text-slate-400 shrink-0" />
                  <span>盘点人：</span>
                  <span className="text-slate-700 font-medium">{userMap.get(task.inventoryClerk) || task.inventoryClerk}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Calendar size={11} className="text-slate-400 shrink-0" />
                  <span>截止：</span>
                  <span className="text-slate-700">{formatDate(task.deadline)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Clock size={11} className="text-slate-400 shrink-0" />
                  <span>创建：</span>
                  <span className="text-slate-700">{formatDateTime(task.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 shrink-0">
              {task.status === 'DRAFT' && (
                <button onClick={() => startTask(task.id)} className="px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium hover:shadow-lg hover:shadow-blue-500/30 transition-all">
                  开始盘点
                </button>
              )}
              {task.status === 'IN_PROGRESS' && (
                <>
                  <button onClick={() => cancelTask(task.id)} className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors">
                    取消任务
                  </button>
                  <button onClick={handleComplete} className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all">
                    <CheckCircle2 size={14} /> 完成盘点
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-px bg-slate-100">
          {[
            { label: '盘点项数', value: stats.total, color: 'text-slate-700', icon: Package },
            { label: '已盘', value: stats.checked, color: 'text-emerald-600', icon: CheckCircle2 },
            { label: '待盘', value: stats.pending, color: 'text-amber-600', icon: Clock },
            { label: '盘盈', value: stats.surplus, color: 'text-blue-600', icon: ChevronUp },
            { label: '盘亏', value: stats.deficit, color: 'text-red-600', icon: ChevronDown },
            { label: '完成率', value: `${stats.percent}%`, color: 'text-violet-600', icon: FileBarChart }
          ].map(s => {
            const Icon = s.icon
            return (
              <div key={s.label} className="bg-white p-4">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-1">
                  <Icon size={11} />
                  {s.label}
                </div>
                <div className={`text-2xl font-bold ${s.color} tabular-nums`}>{s.value}</div>
              </div>
            )
          })}
        </div>

        {task.status !== 'DRAFT' && task.status !== 'CANCELLED' && (
          <div className="px-6 py-3">
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  stats.percent === 100
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                    : 'bg-gradient-to-r from-blue-500 to-cyan-500'
                }`}
                style={{ width: `${stats.percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {task.status !== 'DRAFT' && task.status !== 'CANCELLED' && (
        <>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100/80">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1 max-w-md">
                <Package size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={keyword}
                  onChange={e => setKeyword(e.target.value)}
                  placeholder="搜索资产名称、编号、保管人..."
                  className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
                />
              </div>
              <div className="flex gap-1">
                {[
                  { k: 'all', l: '全部' },
                  { k: 'PENDING', l: '待盘点' },
                  { k: 'CHECKED', l: '已盘点' }
                ].map(f => (
                  <button
                    key={f.k}
                    onClick={() => setFilterStatus(f.k as any)}
                    className={`px-3.5 py-2 text-xs rounded-xl font-medium transition-all ${
                      filterStatus === f.k
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {f.l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gradient-to-r from-slate-50 to-violet-50/30 border-b border-slate-100">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider w-10"></th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">资产信息</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">类别/部门</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">存放地点</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">账面</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">实盘</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">差异</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.length === 0 ? (
                    <tr><td colSpan={8}><div className="py-16 text-center text-slate-400 text-sm">暂无匹配的盘点项</div></td></tr>
                  ) : (
                    filteredItems.map(item => {
                      const expanded = expandedId === item.id
                      const edit = editValues[item.id] || { qty: item.bookQuantity, reason: '' }
                      const diff = (item.actualQuantity ?? 0) - item.bookQuantity
                      const price = item.asset?.price || 0
                      return (
                        <>
                          <tr
                            key={item.id}
                            onClick={() => canEdit && setExpandedId(expanded ? null : item.id)}
                            className={`hover:bg-blue-50/30 transition-colors ${canEdit ? 'cursor-pointer' : ''}`}
                          >
                            <td className="px-5 py-3">
                              {canEdit && (expanded ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />)}
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center shrink-0">
                                  <Package size={14} className="text-blue-600" />
                                </div>
                                <div>
                                  <div className="text-sm font-medium text-slate-700">{item.asset?.name || '-'}</div>
                                  <div className="text-[11px] text-slate-400 font-mono">{item.asset?.code}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <div className="text-xs space-y-0.5">
                                <div><span className="text-slate-400">类别：</span><span className="text-slate-600">{catMap.get(item.asset?.categoryId || '')}</span></div>
                                <div><span className="text-slate-400">部门：</span><span className="text-slate-600">{deptMap.get(item.asset?.departmentId || '')}</span></div>
                              </div>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-1 text-xs text-slate-600">
                                <MapPin size={10} className="text-slate-400" />
                                {item.asset?.location}
                              </div>
                            </td>
                            <td className="px-5 py-3 text-center">
                              <span className="text-sm font-semibold text-slate-700 tabular-nums">{item.bookQuantity}</span>
                            </td>
                            <td className="px-5 py-3 text-center">
                              {item.status === 'CHECKED' ? (
                                <span className="text-sm font-semibold text-slate-700 tabular-nums">{item.actualQuantity}</span>
                              ) : (
                                <span className="text-xs text-slate-400">-</span>
                              )}
                            </td>
                            <td className="px-5 py-3 text-center">
                              {item.status === 'CHECKED' && diff !== 0 ? (
                                <div>
                                  <span className={`text-sm font-bold tabular-nums ${diff > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                    {diff > 0 ? `+${diff}` : diff}
                                  </span>
                                  <div className={`text-[10px] ${diff > 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                    {formatCurrency(Math.abs(diff) * price)}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-300">-</span>
                              )}
                            </td>
                            <td className="px-5 py-3 text-center">
                              <StatusBadge variant={item.status === 'CHECKED' ? 'success' : 'warning'}>
                                {item.status === 'CHECKED' ? '已盘' : '待盘'}
                              </StatusBadge>
                            </td>
                          </tr>
                          {expanded && canEdit && (
                            <tr className="bg-violet-50/30">
                              <td colSpan={8} className="px-5 py-4">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                  <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1.5">实盘数量</label>
                                    <input
                                      type="number"
                                      min={0}
                                      value={edit.qty}
                                      onChange={e => handleQtyChange(item.id, Number(e.target.value))}
                                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none bg-white"
                                    />
                                  </div>
                                  <div className="md:col-span-2">
                                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                                      差异原因 {diff !== 0 && <span className="text-amber-600">(实盘≠账面时必填)</span>}
                                    </label>
                                    <input
                                      type="text"
                                      value={edit.reason}
                                      onChange={e => handleReasonChange(item.id, e.target.value)}
                                      placeholder={diff === 0 ? '（无差异可留空）' : '请说明差异原因...'}
                                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 outline-none bg-white"
                                    />
                                  </div>
                                </div>
                                <div className="flex justify-end gap-2 mt-4">
                                  <button
                                    onClick={() => setExpandedId(null)}
                                    className="px-4 py-2 text-xs rounded-xl border border-slate-200 text-slate-600 hover:bg-white transition-colors"
                                  >
                                    取消
                                  </button>
                                  <button
                                    onClick={() => handleSaveItem(item.id)}
                                    className="flex items-center gap-1.5 px-4 py-2 text-xs rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white font-medium hover:shadow-md hover:shadow-violet-500/30 transition-all"
                                  >
                                    <Save size={12} /> 保存盘点
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
