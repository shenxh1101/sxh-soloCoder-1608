import { useState, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Plus, ClipboardCheck, Clock, CheckCircle2, XCircle,
  FileBarChart, Users, Calendar, ArrowRight, AlertTriangle, Filter, Eye
} from 'lucide-react'
import StatusBadge from '../../components/StatusBadge'
import { useInventoryStore } from '../../store/useInventoryStore'
import { useAssetStore } from '../../store/useAssetStore'
import { useSystemStore } from '../../store/useSystemStore'
import { formatDate, formatDateTime } from '../../utils/format'

export default function InventoryList() {
  const navigate = useNavigate()
  const { tasks, getItemsByTaskId, startTask, cancelTask } = useInventoryStore()
  const { departments, categories, users } = useAssetStore()
  const { currentRole } = useSystemStore()

  const [activeTab, setActiveTab] = useState<'all' | 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'>('all')
  const [scopeFilter, setScopeFilter] = useState('')

  const canCreate = currentRole === 'ADMIN' || currentRole === 'SYSTEM_ADMIN'

  const deptMap = useMemo(() => new Map(departments.map(d => [d.id, d.name])), [departments])
  const catMap = useMemo(() => new Map(categories.map(c => [c.id, c.name])), [categories])
  const userMap = useMemo(() => new Map(users.map(u => [u.id, u.name])), [users])

  const filtered = useMemo(() => {
    let result = [...tasks].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    if (activeTab !== 'all') result = result.filter(t => t.status === activeTab)
    if (scopeFilter) {
      result = result.filter(t =>
        t.scopeType === 'DEPARTMENT'
          ? t.scopeValue === scopeFilter || t.scopeValue === 'all'
          : t.scopeValue === scopeFilter
      )
    }
    return result
  }, [tasks, activeTab, scopeFilter])

  const stats = useMemo(() => ({
    all: tasks.length,
    DRAFT: tasks.filter(t => t.status === 'DRAFT').length,
    IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS').length,
    COMPLETED: tasks.filter(t => t.status === 'COMPLETED').length,
    CANCELLED: tasks.filter(t => t.status === 'CANCELLED').length
  }), [tasks])

  const getScopeText = (t: typeof tasks[number]) => {
    if (t.scopeValue === 'all') return '全公司'
    return t.scopeType === 'DEPARTMENT' ? (deptMap.get(t.scopeValue) || '-') : (catMap.get(t.scopeValue) || '-')
  }

  const getProgress = (taskId: string) => {
    const items = getItemsByTaskId(taskId)
    if (items.length === 0) return { done: 0, total: 0, percent: 0 }
    const done = items.filter(i => i.status === 'CHECKED').length
    return { done, total: items.length, percent: Math.round(done / items.length * 100) }
  }

  const invVariantMap: Record<string, 'neutral' | 'info' | 'success' | 'danger'> = {
    DRAFT: 'neutral',
    IN_PROGRESS: 'info',
    COMPLETED: 'success',
    CANCELLED: 'danger'
  }

  const tabs = [
    { key: 'all' as const, label: '全部' },
    { key: 'DRAFT' as const, label: '草稿' },
    { key: 'IN_PROGRESS' as const, label: '进行中' },
    { key: 'COMPLETED' as const, label: '已完成' },
    { key: 'CANCELLED' as const, label: '已取消' }
  ]

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">盘点任务管理</h2>
            <p className="text-xs text-slate-500 mt-0.5">管理资产盘点任务，查看进度和结果</p>
          </div>
          <div className="flex items-center gap-2">
            {canCreate && (
              <button
                onClick={() => navigate('/inventory/new')}
                className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium hover:shadow-lg hover:shadow-blue-500/30 transition-all"
              >
                <Plus size={16} /> 创建盘点任务
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex gap-1">
            {tabs.map(tab => {
              const active = activeTab === tab.key
              const count = stats[tab.key]
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3.5 py-1.5 text-xs rounded-lg font-medium transition-all ${
                    active
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                  <span className={`ml-1.5 px-1.5 py-0.5 text-[10px] rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  }`}>
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <Filter size={12} className="text-slate-400" />
            <select
              value={scopeFilter}
              onChange={e => setScopeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-600 focus:border-blue-400 outline-none"
            >
              <option value="">全部范围</option>
              <optgroup label="按部门">
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </optgroup>
              <optgroup label="按类别">
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 bg-white rounded-2xl p-10 shadow-sm border border-slate-100/80 flex flex-col items-center gap-3 text-slate-400">
            <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center">
              <ClipboardCheck size={32} className="text-slate-200" />
            </div>
            <p className="text-sm">暂无盘点任务</p>
            {canCreate && (
              <button
                onClick={() => navigate('/inventory/new')}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                创建第一个盘点任务 →
              </button>
            )}
          </div>
        ) : (
          filtered.map(task => {
            const progress = getProgress(task.id)
            return (
              <div key={task.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80 hover:shadow-md hover:border-slate-200/80 transition-all group">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0 pr-3">
                    <h3 className="text-sm font-semibold text-slate-800 truncate group-hover:text-blue-700 transition-colors">
                      {task.taskName}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      创建于 {formatDateTime(task.createdAt)}
                    </p>
                  </div>
                  <StatusBadge variant={invVariantMap[task.status]}>
                    {task.status === 'DRAFT' ? '草稿' : task.status === 'IN_PROGRESS' ? '进行中' : task.status === 'COMPLETED' ? '已完成' : '已取消'}
                  </StatusBadge>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-medium">
                      {task.scopeType === 'DEPARTMENT' ? '按部门' : '按类别'}
                    </span>
                    <span>{getScopeText(task)}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Users size={11} className="text-slate-400" />
                    盘点人：{userMap.get(task.inventoryClerk) || task.inventoryClerk}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Calendar size={11} className="text-slate-400" />
                    截止：{formatDate(task.deadline)}
                  </div>
                </div>

                {task.status !== 'DRAFT' && task.status !== 'CANCELLED' && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                      <span>盘点进度</span>
                      <span className="font-medium text-slate-700">{progress.done}/{progress.total}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          progress.percent === 100
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                            : 'bg-gradient-to-r from-blue-500 to-cyan-500'
                        }`}
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div className="flex gap-1">
                    {task.status === 'DRAFT' && canCreate && (
                      <button
                        onClick={() => startTask(task.id)}
                        className="px-3 py-1.5 text-[11px] rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
                      >
                        开始盘点
                      </button>
                    )}
                    {task.status === 'IN_PROGRESS' && (
                      <button
                        onClick={() => navigate(`/inventory/${task.id}`)}
                        className="px-3 py-1.5 text-[11px] rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-medium hover:bg-blue-100 transition-colors"
                      >
                        录入实盘
                      </button>
                    )}
                    {task.status === 'COMPLETED' && (
                      <button
                        onClick={() => navigate(`/inventory/${task.id}/report`)}
                        className="px-3 py-1.5 text-[11px] rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium hover:bg-emerald-100 transition-colors flex items-center gap-1"
                      >
                        <FileBarChart size={11} /> 查看报表
                      </button>
                    )}
                    {(task.status === 'DRAFT' || task.status === 'IN_PROGRESS') && canCreate && (
                      <button
                        onClick={() => cancelTask(task.id)}
                        className="px-3 py-1.5 text-[11px] rounded-lg text-slate-500 hover:bg-slate-50 transition-colors"
                      >
                        取消
                      </button>
                    )}
                  </div>
                  <Link
                    to={`/inventory/${task.id}`}
                    className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-blue-600 transition-colors font-medium"
                  >
                    详情 <ArrowRight size={11} />
                  </Link>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
