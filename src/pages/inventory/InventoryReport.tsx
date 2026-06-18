import { useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import ReactECharts from 'echarts-for-react'
import {
  ArrowLeft, FileBarChart, Download, Users, Calendar,
  Package, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2, Clock
} from 'lucide-react'
import { useInventoryStore } from '../../store/useInventoryStore'
import { useAssetStore } from '../../store/useAssetStore'
import { exportInventoryToExcel } from '../../utils/export'
import { formatCurrency, formatDate, formatDateTime } from '../../utils/format'
import StatusBadge from '../../components/StatusBadge'
import StatCard from '../../components/StatCard'

export default function InventoryReport() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const tasks = useInventoryStore(s => s.tasks)
  const items = useInventoryStore(s => s.items)
  const assets = useAssetStore(s => s.assets)
  const departments = useAssetStore(s => s.departments)
  const categories = useAssetStore(s => s.categories)
  const users = useAssetStore(s => s.users)

  const task = useMemo(() => (id ? tasks.find(t => t.id === id) : undefined), [id, tasks])
  const enrichedItems = useMemo(() => {
    if (!id) return []
    return items.filter(i => i.taskId === id).map(i => ({
      ...i,
      asset: assets.find(a => a.id === i.assetId)
    }))
  }, [id, items, assets])

  const report = useMemo(() => {
    if (!id) return null
    const total = enrichedItems.length
    const checked = enrichedItems.filter(i => i.status === 'CHECKED').length
    let surplusCount = 0
    let deficitCount = 0
    let surplusValue = 0
    let deficitValue = 0
    let totalBookQty = 0
    const deptStats = new Map<string, { deptId: string; count: number; value: number }>()
    enrichedItems.forEach(item => {
      totalBookQty += item.bookQuantity
      if (item.status === 'CHECKED' && item.asset) {
        const diff = (item.actualQuantity ?? 0) - item.bookQuantity
        const price = item.asset.price
        if (diff > 0) {
          surplusCount += 1
          surplusValue += diff * price
        } else if (diff < 0) {
          deficitCount += 1
          deficitValue += Math.abs(diff) * price
        }
        const deptId = item.asset.departmentId
        const existing = deptStats.get(deptId) || { deptId, count: 0, value: 0 }
        deptStats.set(deptId, existing)
      }
    })
    return {
      totalItems: total,
      checkedItems: checked,
      pendingItems: total - checked,
      surplusCount, deficitCount,
      surplusAmount: surplusValue, deficitAmount: deficitValue,
      totalBookQty,
      deptBreakdown: Array.from(deptStats.values())
    }
  }, [id, enrichedItems])

  const deptMap = useMemo(() => new Map(departments.map(d => [d.id, d.name])), [departments])
  const catMap = useMemo(() => new Map(categories.map(c => [c.id, c.name])), [categories])
  const userMap = useMemo(() => new Map(users.map(u => [u.id, u.name])), [users])

  const scopeText = useMemo(() => {
    if (!task) return '-'
    if (task.scopeValue === 'all') return '全公司'
    return task.scopeType === 'DEPARTMENT'
      ? (deptMap.get(task.scopeValue) || '-')
      : (catMap.get(task.scopeValue) || '-')
  }, [task, deptMap, catMap])

  const diffChartOption = useMemo(() => {
    const deptDiffMap = new Map<string, { surplus: number; deficit: number }>()
    departments.forEach(d => deptDiffMap.set(d.id, { surplus: 0, deficit: 0 }))
    enrichedItems.forEach(item => {
      if (item.status !== 'CHECKED' || !item.asset) return
      const diff = (item.actualQuantity ?? 0) - item.bookQuantity
      if (diff === 0) return
      const deptData = deptDiffMap.get(item.asset.departmentId)
      if (!deptData) return
      const price = item.asset.price
      if (diff > 0) deptData.surplus += Math.abs(diff) * price
      else deptData.deficit += Math.abs(diff) * price
    })
    const names = Array.from(deptDiffMap.keys()).map(id => deptMap.get(id)?.slice(0, 4) || '')
    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, formatter: (params: any[]) => {
        const name = params[0].name
        let html = `${name}<br/>`
        params.forEach((p: any) => { html += `${p.marker}${p.seriesName}：${formatCurrency(p.value)}<br/>` })
        return html
      }},
      legend: { bottom: 0, textStyle: { fontSize: 11, color: '#64748b' } },
      grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
      xAxis: { type: 'category', data: names, axisLabel: { color: '#64748b', fontSize: 11 }, axisLine: { lineStyle: { color: '#e2e8f0' } }, axisTick: { show: false } },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#94a3b8', fontSize: 10, formatter: (v: number) => v >= 10000 ? (v / 10000).toFixed(0) + '万' : v },
        splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } }
      },
      series: [
        {
          name: '盘盈金额', type: 'bar', barWidth: '35%',
          data: Array.from(deptDiffMap.values()).map(d => d.surplus),
          itemStyle: { borderRadius: [4, 4, 0, 0], color: '#10b981' }
        },
        {
          name: '盘亏金额', type: 'bar', barWidth: '35%',
          data: Array.from(deptDiffMap.values()).map(d => -d.deficit),
          itemStyle: { borderRadius: [0, 0, 4, 4], color: '#ef4444' }
        }
      ]
    }
  }, [enrichedItems, departments, deptMap])

  const handleExport = () => {
    if (task && enrichedItems.length > 0) {
      exportInventoryToExcel(task, enrichedItems, departments, categories, users, `盘点报告_${task.taskName}.xlsx`)
    }
  }

  if (!task || !report) {
    return (
      <div className="max-w-xl mx-auto">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-5">
          <ArrowLeft size={16} /> 返回
        </button>
        <div className="bg-white rounded-2xl p-10 shadow-sm border border-slate-100/80 text-center text-slate-400">
          <AlertTriangle size={32} className="mx-auto mb-3 text-slate-300" />
          <p className="text-sm">盘点任务不存在或报表尚未生成</p>
        </div>
      </div>
    )
  }

  const checkedItems = enrichedItems.filter(i => i.status === 'CHECKED')
  const surplusChecked = checkedItems.filter(i => (i.actualQuantity ?? 0) > i.bookQuantity)
  const deficitChecked = checkedItems.filter(i => (i.actualQuantity ?? 0) < i.bookQuantity)
  const pendingItemsList = enrichedItems.filter(i => i.status === 'PENDING')

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors">
            <ArrowLeft size={16} /> 返回
          </button>
          <Link to={`/inventory/${task.id}`} className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            返回盘点任务
          </Link>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
        >
          <Download size={16} /> 导出报表
        </button>
      </div>

      <div className="bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-600 rounded-2xl p-6 text-white shadow-xl shadow-blue-500/20 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-10 bottom-0 w-40 h-40 rounded-full bg-cyan-400/20 blur-2xl" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 text-white/80 text-xs">
              <FileBarChart size={14} />
              盘盈盘亏报表
            </div>
            <h2 className="text-2xl font-bold mb-1">{task.taskName}</h2>
            <div className="flex flex-wrap items-center gap-4 text-sm text-white/80">
              <span className="flex items-center gap-1"><span className="px-1.5 py-0.5 rounded bg-white/20">{task.scopeType === 'DEPARTMENT' ? '按部门' : '按类别'}</span> {scopeText}</span>
              <span className="flex items-center gap-1.5"><Users size={12} /> 盘点人：{userMap.get(task.inventoryClerk) || task.inventoryClerk}</span>
              <span className="flex items-center gap-1.5"><Calendar size={12} /> 完成：{task.completedAt ? formatDateTime(task.completedAt) : '-'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="盘点项数"
          value={report.totalItems}
          description={`已盘 ${report.checkedItems} / 待盘 ${report.pendingItems}`}
          icon={<Package size={20} />}
          gradient="from-blue-500 to-blue-600"
        />
        <StatCard
          title="账面总数量"
          value={report.totalBookQty}
          description="系统登记数量"
          icon={<CheckCircle2 size={20} />}
          gradient="from-slate-500 to-slate-600"
        />
        <StatCard
          title={`盘盈 (${report.surplusCount}项)`}
          value={formatCurrency(report.surplusAmount)}
          description="实盘大于账面"
          icon={<TrendingUp size={20} />}
          gradient="from-emerald-500 to-teal-600"
        />
        <StatCard
          title={`盘亏 (${report.deficitCount}项)`}
          value={formatCurrency(report.deficitAmount)}
          description="实盘小于账面"
          icon={<TrendingDown size={20} />}
          gradient="from-rose-500 to-red-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <h3 className="text-base font-semibold text-slate-800 mb-4">各部门盘盈盘亏金额</h3>
          <ReactECharts option={diffChartOption} style={{ height: 320 }} />
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <h3 className="text-base font-semibold text-slate-800 mb-4">盘点结果分布</h3>
          <div className="grid grid-cols-3 gap-3 h-[320px]">
            <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-2">
                <CheckCircle2 size={22} className="text-emerald-600" />
              </div>
              <div className="text-3xl font-bold text-emerald-700">{report.checkedItems - report.surplusCount - report.deficitCount}</div>
              <div className="text-xs text-emerald-600 mt-1">账实相符</div>
              <div className="text-[10px] text-emerald-500 mt-2">
                {report.checkedItems > 0 ? Math.round((report.checkedItems - report.surplusCount - report.deficitCount) / report.checkedItems * 100) : 0}%
              </div>
            </div>
            <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mb-2">
                <TrendingUp size={22} className="text-blue-600" />
              </div>
              <div className="text-3xl font-bold text-blue-700">{report.surplusCount}</div>
              <div className="text-xs text-blue-600 mt-1">盘盈项</div>
              <div className="text-[10px] text-blue-500 mt-2">{formatCurrency(report.surplusAmount)}</div>
            </div>
            <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-gradient-to-br from-red-50 to-pink-50 border border-red-100">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mb-2">
                <TrendingDown size={22} className="text-red-600" />
              </div>
              <div className="text-3xl font-bold text-red-700">{report.deficitCount}</div>
              <div className="text-xs text-red-600 mt-1">盘亏项</div>
              <div className="text-[10px] text-red-500 mt-2">{formatCurrency(report.deficitAmount)}</div>
            </div>
          </div>
        </div>
      </div>

      {surplusChecked.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50/50 to-transparent">
            <h3 className="text-sm font-semibold text-emerald-700 flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-600" />
              盘盈明细（{surplusChecked.length}项）
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-emerald-50/30 border-b border-emerald-100/60">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-emerald-700">资产信息</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-emerald-700">部门/类别</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-emerald-700">账面</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-emerald-700">实盘</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-emerald-700">盘盈数量</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-emerald-700">单价</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-emerald-700">盘盈金额</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-emerald-700">原因</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50">
                {surplusChecked.map(item => {
                  const diff = (item.actualQuantity ?? 0) - item.bookQuantity
                  const price = item.asset?.price || 0
                  return (
                    <tr key={item.id} className="hover:bg-emerald-50/30 transition-colors">
                      <td className="px-5 py-3">
                        <div className="text-sm font-medium text-slate-700">{item.asset?.name || '-'}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{item.asset?.code}</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-xs space-y-0.5">
                          <div>{deptMap.get(item.asset?.departmentId || '')}</div>
                          <div className="text-slate-400">{catMap.get(item.asset?.categoryId || '')}</div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-center text-sm text-slate-600 tabular-nums">{item.bookQuantity}</td>
                      <td className="px-5 py-3 text-center text-sm font-semibold text-slate-700 tabular-nums">{item.actualQuantity}</td>
                      <td className="px-5 py-3 text-center text-sm font-bold text-emerald-600 tabular-nums">+{diff}</td>
                      <td className="px-5 py-3 text-right text-sm text-slate-600 tabular-nums">{formatCurrency(price)}</td>
                      <td className="px-5 py-3 text-right text-sm font-bold text-emerald-600 tabular-nums">{formatCurrency(diff * price)}</td>
                      <td className="px-5 py-3 text-xs text-slate-500 max-w-[200px]">{item.differenceReason || '-'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {deficitChecked.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-red-50/50 to-transparent">
            <h3 className="text-sm font-semibold text-red-700 flex items-center gap-2">
              <TrendingDown size={16} className="text-red-600" />
              盘亏明细（{deficitChecked.length}项）
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-red-50/30 border-b border-red-100/60">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-red-700">资产信息</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-red-700">部门/类别</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-red-700">账面</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-red-700">实盘</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-red-700">盘亏数量</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-red-700">单价</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-red-700">盘亏金额</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-red-700">原因</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-50">
                {deficitChecked.map(item => {
                  const diff = item.bookQuantity - (item.actualQuantity ?? 0)
                  const price = item.asset?.price || 0
                  return (
                    <tr key={item.id} className="hover:bg-red-50/30 transition-colors">
                      <td className="px-5 py-3">
                        <div className="text-sm font-medium text-slate-700">{item.asset?.name || '-'}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{item.asset?.code}</div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-xs space-y-0.5">
                          <div>{deptMap.get(item.asset?.departmentId || '')}</div>
                          <div className="text-slate-400">{catMap.get(item.asset?.categoryId || '')}</div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-center text-sm text-slate-600 tabular-nums">{item.bookQuantity}</td>
                      <td className="px-5 py-3 text-center text-sm font-semibold text-slate-700 tabular-nums">{item.actualQuantity}</td>
                      <td className="px-5 py-3 text-center text-sm font-bold text-red-600 tabular-nums">-{diff}</td>
                      <td className="px-5 py-3 text-right text-sm text-slate-600 tabular-nums">{formatCurrency(price)}</td>
                      <td className="px-5 py-3 text-right text-sm font-bold text-red-600 tabular-nums">{formatCurrency(diff * price)}</td>
                      <td className="px-5 py-3 text-xs text-slate-500 max-w-[200px]">{item.differenceReason || '-'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pendingItemsList.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-amber-50/50 to-transparent">
            <h3 className="text-sm font-semibold text-amber-700 flex items-center gap-2">
              <Clock size={16} className="text-amber-600" />
              待盘项目（{pendingItemsList.length}项）
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-amber-50/30 border-b border-amber-100/60">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-amber-700">资产信息</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-amber-700">部门/类别</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-amber-700">账面数量</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-amber-700">实盘数量</th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-amber-700">状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-50">
                {pendingItemsList.map(item => (
                  <tr key={item.id} className="hover:bg-amber-50/30 transition-colors">
                    <td className="px-5 py-3">
                      <div className="text-sm font-medium text-slate-700">{item.asset?.name || '-'}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{item.asset?.code}</div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="text-xs space-y-0.5">
                        <div>{deptMap.get(item.asset?.departmentId || '')}</div>
                        <div className="text-slate-400">{catMap.get(item.asset?.categoryId || '')}</div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-center text-sm text-slate-600 tabular-nums">{item.bookQuantity}</td>
                    <td className="px-5 py-3 text-center text-sm text-slate-400">未录入</td>
                    <td className="px-5 py-3 text-center">
                      <StatusBadge variant="warning">待盘</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
