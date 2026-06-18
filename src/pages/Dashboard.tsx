import { useEffect, useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import {
  Package, Box, Archive, Wrench, Trash2, AlertTriangle,
  Plus, ClipboardCheck, FileSpreadsheet, Clock, Users, ShoppingCart
} from 'lucide-react'
import { useNavigate, Link } from 'react-router-dom'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { useAssetStore } from '../store/useAssetStore'
import { useRequisitionStore } from '../store/useRequisitionStore'
import { useInventoryStore } from '../store/useInventoryStore'
import { useSystemStore } from '../store/useSystemStore'
import { formatCurrency, formatDateTime, getRequisitionStatusColor, getRequisitionStatusText } from '../utils/format'

export default function Dashboard() {
  const navigate = useNavigate()
  const [currentTime, setCurrentTime] = useState(new Date())

  const assets = useAssetStore(s => s.assets)
  const departments = useAssetStore(s => s.departments)
  const categories = useAssetStore(s => s.categories)
  const users = useAssetStore(s => s.users)

  const requisitions = useRequisitionStore(s => s.requisitions)
  const inventoryTasks = useInventoryStore(s => s.tasks)

  const currentUserId = useSystemStore(s => s.currentUserId)
  const currentRole = useSystemStore(s => s.currentRole)

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  const stats = useMemo(() => {
    const inStockCount = assets.filter(a => a.status === 'IN_STOCK').length
    const inUseCount = assets.filter(a => a.status === 'IN_USE').length
    const repairingCount = assets.filter(a => a.status === 'REPAIRING').length
    const scrappedCount = assets.filter(a => a.status === 'SCRAPPED').length
    const totalValue = assets.reduce((sum, a) => sum + a.price, 0)
    return {
      totalCount: assets.length,
      inStockCount, inUseCount, repairingCount, scrappedCount,
      totalValue
    }
  }, [assets])

  const currentUser = useMemo(() => users.find(u => u.id === currentUserId), [users, currentUserId])

  const deptMap = useMemo(() => new Map(departments.map(d => [d.id, d.name])), [departments])
  const userMap = useMemo(() => new Map(users.map(u => [u.id, u.name])), [users])

  const enrichedRecentReqs = useMemo(() => {
    return [...requisitions]
      .sort((a, b) => new Date(b.applyTime).getTime() - new Date(a.applyTime).getTime())
      .slice(0, 5)
      .map(r => ({
        ...r,
        asset: assets.find(a => a.id === r.assetId),
        applicant: users.find(u => u.id === r.applicantId)
      }))
  }, [requisitions, assets, users])

  const pendingCount = useMemo(() => {
    if (currentRole === 'MANAGER') {
      const deptUserIds = users.filter(u => u.departmentId === currentUser?.departmentId).map(u => u.id)
      return requisitions.filter(r => r.status === 'PENDING' && deptUserIds.includes(r.applicantId)).length
    }
    return requisitions.filter(r => r.status === 'PENDING').length
  }, [requisitions, currentRole, currentUser, users])

  const pendingInventoryTasks = useMemo(() => {
    return inventoryTasks.filter(t => t.status === 'IN_PROGRESS' || t.status === 'DRAFT').slice(0, 5)
  }, [inventoryTasks])

  const deptDistribution = useMemo(() => {
    const deptDataMap = new Map<string, { name: string; count: number; value: number }>()
    departments.forEach(d => deptDataMap.set(d.id, { name: d.name, count: 0, value: 0 }))
    assets.forEach(a => {
      const dept = deptDataMap.get(a.departmentId)
      if (dept) {
        dept.count++
        dept.value += a.price
      }
    })
    const data = Array.from(deptDataMap.values()).filter(d => d.count > 0)
    return {
      pieOption: {
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { bottom: 0, type: 'scroll', textStyle: { fontSize: 11, color: '#64748b' } },
        color: ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899'],
        series: [{
          type: 'pie',
          radius: ['45%', '70%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
          label: { show: true, fontSize: 10, color: '#475569', formatter: '{d}%' },
          data: data.map(d => ({ name: d.name, value: d.count }))
        }]
      },
      barOption: {
        tooltip: {
          trigger: 'axis', axisPointer: { type: 'shadow' },
          formatter: (p: any[]) => `${p[0].name}<br/>资产价值：${formatCurrency(p[0].value)}`
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
        xAxis: {
          type: 'category',
          data: Array.from(deptDataMap.values()).map(d => d.name.length > 4 ? d.name.slice(0, 4) + '…' : d.name),
          axisLabel: { color: '#64748b', fontSize: 11 },
          axisLine: { lineStyle: { color: '#e2e8f0' } },
          axisTick: { show: false }
        },
        yAxis: {
          type: 'value',
          axisLabel: {
            color: '#94a3b8', fontSize: 10,
            formatter: (v: number) => v >= 10000 ? (v / 10000).toFixed(0) + '万' : v
          },
          splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } }
        },
        series: [{
          type: 'bar',
          data: Array.from(deptDataMap.values()).map(d => d.value),
          barWidth: '50%',
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: '#3b82f6' },
                { offset: 1, color: '#06b6d4' }
              ]
            }
          }
        }]
      }
    }
  }, [assets, departments])

  const categoryDistribution = useMemo(() => {
    const catMap = new Map<string, { name: string; count: number }>()
    categories.forEach(c => catMap.set(c.id, { name: c.name, count: 0 }))
    assets.forEach(a => {
      const cat = catMap.get(a.categoryId)
      if (cat) cat.count++
    })
    return {
      option: {
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { orient: 'vertical', right: 10, top: 'center', textStyle: { fontSize: 11, color: '#64748b' } },
        color: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'],
        series: [{
          type: 'pie',
          radius: '65%',
          center: ['35%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
          label: { show: false },
          labelLine: { show: false },
          data: Array.from(catMap.values()).filter(c => c.count > 0).map(c => ({
            name: c.name, value: c.count
          }))
        }]
      }
    }
  }, [assets, categories])

  const roleText =
    currentRole === 'ADMIN' ? '资产管理员'
      : currentRole === 'MANAGER' ? '部门主管'
        : currentRole === 'SYSTEM_ADMIN' ? '系统管理员'
          : '普通员工'

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-cyan-600 rounded-2xl p-6 text-white shadow-xl shadow-blue-500/20 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-10 bottom-0 w-40 h-40 rounded-full bg-cyan-400/20 blur-2xl" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Clock size={14} className="opacity-80" />
              <span className="text-sm opacity-90">
                {currentTime.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight mb-1">
              {currentUser?.name}，欢迎回来！
            </h2>
            <p className="text-sm text-blue-100/80">
              当前角色：{roleText}
              {pendingCount > 0 && ` · 您有 ${pendingCount} 条待审批事项`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate('/assets/new')}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur rounded-xl text-sm font-medium transition-all border border-white/20"
            >
              <Plus size={16} /> 登记资产
            </button>
            <button
              onClick={() => navigate('/inventory/new')}
              className="flex items-center gap-2 px-4 py-2.5 bg-white text-blue-700 hover:bg-blue-50 rounded-xl text-sm font-medium transition-all shadow-lg shadow-blue-900/20"
            >
              <ClipboardCheck size={16} /> 发起盘点
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="资产总数" value={stats.totalCount} icon={<Package size={20} />}
          description="全部在册固定资产" gradient="from-blue-500 to-blue-600" />
        <StatCard title="在库资产" value={stats.inStockCount} icon={<Box size={20} />}
          description="状态正常可领用" gradient="from-emerald-500 to-teal-600" />
        <StatCard title="使用中" value={stats.inUseCount} icon={<Archive size={20} />}
          description="已被领用的资产" gradient="from-cyan-500 to-sky-600" />
        <StatCard title="维修中" value={stats.repairingCount} icon={<Wrench size={20} />}
          description="待维修或维修中" gradient="from-amber-500 to-orange-600" />
        <StatCard title="已报废" value={stats.scrappedCount} icon={<Trash2 size={20} />}
          description="已完成报废处置" gradient="from-slate-500 to-slate-700" />
        <StatCard title="资产总价值" value={formatCurrency(stats.totalValue)} icon={<ShoppingCart size={20} />}
          description="账面价值合计" gradient="from-violet-500 to-purple-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-800">各部门资产分布</h3>
              <p className="text-xs text-slate-500 mt-0.5">按资产数量统计</p>
            </div>
          </div>
          <ReactECharts option={deptDistribution.pieOption} style={{ height: 280 }} />
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-800">资产类别占比</h3>
              <p className="text-xs text-slate-500 mt-0.5">按资产类别分类</p>
            </div>
          </div>
          <ReactECharts option={categoryDistribution.option} style={{ height: 280 }} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-800">各部门资产价值</h3>
              <p className="text-xs text-slate-500 mt-0.5">资产总价值对比</p>
            </div>
          </div>
          <ReactECharts option={deptDistribution.barOption} style={{ height: 280 }} />
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-800">最近领用记录</h3>
              <p className="text-xs text-slate-500 mt-0.5">最新5条</p>
            </div>
            <button onClick={() => navigate('/requisitions')}
              className="text-xs text-blue-600 hover:text-blue-700 font-medium">
              查看全部 →
            </button>
          </div>
          <div className="space-y-3">
            {enrichedRecentReqs.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">暂无领用记录</div>
            ) : (
              enrichedRecentReqs.map(req => (
                <div key={req.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors group">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center shrink-0">
                    <Package size={16} className="text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-700 truncate">
                      {req.asset?.name || '-'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <Users size={10} />
                      {req.applicant?.name || '-'}
                      <span className="text-slate-300">·</span>
                      {formatDateTime(req.applyTime)}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 text-[11px] font-medium rounded-md border shrink-0 ${getRequisitionStatusColor(req.status)}`}>
                    {getRequisitionStatusText(req.status)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-slate-800">待办盘点任务</h3>
              {pendingInventoryTasks.length > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  {pendingInventoryTasks.length}
                </span>
              )}
            </div>
            <button onClick={() => navigate('/inventory')}
              className="text-xs text-blue-600 hover:text-blue-700 font-medium">
              管理盘点 →
            </button>
          </div>
          <div className="space-y-3">
            {pendingInventoryTasks.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm flex flex-col items-center gap-2">
                <AlertTriangle size={28} className="text-slate-300" />
                暂无待办盘点任务
              </div>
            ) : (
              pendingInventoryTasks.map(task => (
                <Link key={task.id} to={`/inventory/${task.id}`}
                  className="block p-4 rounded-xl border border-slate-100 hover:border-blue-200 hover:shadow-sm transition-all group">
                  <div className="flex items-start justify-between mb-2">
                    <div className="font-medium text-slate-700 group-hover:text-blue-700 transition-colors">
                      {task.taskName}
                    </div>
                    <span className={`px-2 py-0.5 text-[11px] font-medium rounded-md border ${
                      task.status === 'IN_PROGRESS'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}>
                      {task.status === 'IN_PROGRESS' ? '进行中' : '草稿'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>截止：{task.deadline}</span>
                    <span className="text-slate-300">·</span>
                    <FileSpreadsheet size={11} />
                    盘点人：{userMap.get(task.inventoryClerk) || task.inventoryClerk}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {task.scopeType === 'DEPARTMENT'
                      ? (task.scopeValue === 'all' ? '全公司' : deptMap.get(task.scopeValue))
                      : categories.find(c => c.id === task.scopeValue)?.name}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-base font-semibold text-slate-800">快速导航</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: '资产列表', path: '/assets', icon: Package, color: 'from-blue-500 to-blue-600' },
              { label: '登记资产', path: '/assets/new', icon: Plus, color: 'from-emerald-500 to-teal-600' },
              { label: '领用申请', path: '/requisitions', icon: Archive, color: 'from-cyan-500 to-sky-600' },
              { label: '审批管理', path: '/requisitions/approve', icon: Users, color: 'from-amber-500 to-orange-600' },
              { label: '盘点管理', path: '/inventory', icon: ClipboardCheck, color: 'from-violet-500 to-purple-600' },
              { label: '导出中心', path: '/export', icon: FileSpreadsheet, color: 'from-rose-500 to-pink-600' }
            ].map(item => {
              const Icon = item.icon
              return (
                <Link key={item.path} to={item.path}
                  className="group flex flex-col items-center gap-2 p-4 rounded-xl border border-slate-100 hover:border-slate-200 hover:shadow-md hover:-translate-y-0.5 transition-all">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shadow-md group-hover:scale-110 transition-transform`}>
                    <Icon size={18} />
                  </div>
                  <span className="text-xs font-medium text-slate-600 group-hover:text-slate-800">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
