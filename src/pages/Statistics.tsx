import { useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import {
  Package, Users, Tags, TrendingUp, BarChart3,
  PieChart, ListOrdered, Calendar, Download
} from 'lucide-react'
import StatCard from '../components/StatCard'
import { useAssetStore } from '../store/useAssetStore'
import { useRequisitionStore } from '../store/useRequisitionStore'
import { formatCurrency } from '../utils/format'
import { exportTrendSummaryToExcel } from '../utils/export'

export default function Statistics() {
  const { assets, departments, categories } = useAssetStore()
  const rawAssets = useAssetStore(s => s.assets)
  const requisitions = useRequisitionStore(s => s.requisitions)
  const [activeTab, setActiveTab] = useState<'department' | 'category'>('department')
  const [trendFilter, setTrendFilter] = useState<'all' | 'department' | 'category'>('all')
  const [trendValue, setTrendValue] = useState<string>('all')

  const stats = useMemo(() => {
    const a = rawAssets
    return {
      totalCount: a.length,
      totalValue: a.reduce((sum, x) => sum + x.price, 0),
      inStockCount: a.filter(x => x.status === 'IN_STOCK').length,
      inUseCount: a.filter(x => x.status === 'IN_USE').length,
      repairingCount: a.filter(x => x.status === 'REPAIRING').length,
      scrappedCount: a.filter(x => x.status === 'SCRAPPED').length,
      reservedCount: a.filter(x => x.status === 'RESERVED').length
    }
  }, [rawAssets])

  const deptMap = useMemo(() => new Map(departments.map(d => [d.id, d.name])), [departments])

  const deptStats = useMemo(() => {
    const map = new Map<string, { name: string; count: number; value: number; avgPrice: number; inStock: number; inUse: number }>()
    departments.forEach(d => map.set(d.id, { name: d.name, count: 0, value: 0, avgPrice: 0, inStock: 0, inUse: 0 }))
    assets.forEach(a => {
      const d = map.get(a.departmentId)
      if (!d) return
      d.count++
      d.value += a.price
      if (a.status === 'IN_STOCK') d.inStock++
      if (a.status === 'IN_USE') d.inUse++
    })
    map.forEach(d => { d.avgPrice = d.count > 0 ? Math.round(d.value / d.count) : 0 })
    return Array.from(map.values()).sort((a, b) => b.value - a.value)
  }, [assets, departments])

  const catStats = useMemo(() => {
    const map = new Map<string, { name: string; count: number; value: number; avgPrice: number }>()
    categories.forEach(c => map.set(c.id, { name: c.name, count: 0, value: 0, avgPrice: 0 }))
    assets.forEach(a => {
      const c = map.get(a.categoryId)
      if (!c) return
      c.count++
      c.value += a.price
    })
    map.forEach(c => { c.avgPrice = c.count > 0 ? Math.round(c.value / c.count) : 0 })
    return Array.from(map.values()).sort((a, b) => b.value - a.value)
  }, [assets, categories])

  const currentStats = activeTab === 'department' ? deptStats : catStats

  const monthLabels = useMemo(() => {
    const labels: string[] = []
    const now = new Date()
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      labels.push(`${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`)
    }
    return labels
  }, [])

  const filteredAssets = useMemo(() => {
    let result = assets
    if (trendFilter === 'department' && trendValue !== 'all') {
      result = result.filter(a => a.departmentId === trendValue)
    } else if (trendFilter === 'category' && trendValue !== 'all') {
      result = result.filter(a => a.categoryId === trendValue)
    }
    return result
  }, [assets, trendFilter, trendValue])

  const trendData = useMemo(() => {
    const newCountArr = new Array(12).fill(0)
    const newValueArr = new Array(12).fill(0)
    const reqCountArr = new Array(12).fill(0)

    filteredAssets.forEach(a => {
      const d = new Date(a.createdAt)
      const key = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`
      const idx = monthLabels.indexOf(key)
      if (idx >= 0) {
        newCountArr[idx]++
        newValueArr[idx] += a.price
      }
    })

    const approvedReqs = requisitions.filter(r => r.status === 'APPROVED' && r.approveTime)
    approvedReqs.forEach(r => {
      const asset = assets.find(a => a.id === r.assetId)
      if (trendFilter === 'department' && trendValue !== 'all' && asset?.departmentId !== trendValue) return
      if (trendFilter === 'category' && trendValue !== 'all' && asset?.categoryId !== trendValue) return
      const d = new Date(r.approveTime!)
      const key = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}`
      const idx = monthLabels.indexOf(key)
      if (idx >= 0) {
        reqCountArr[idx]++
      }
    })

    return { newCountArr, newValueArr, reqCountArr }
  }, [filteredAssets, requisitions, assets, trendFilter, trendValue, monthLabels])

  const trendOption = useMemo(() => ({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      formatter: (params: any[]) => {
        let html = `<div style="font-weight:600;margin-bottom:4px">${params[0].axisValue}</div>`
        params.forEach((p: any) => {
          const unit = p.seriesName === '新增价值' ? '元' : '项'
          const val = p.seriesName === '新增价值' ? formatCurrency(p.value) : p.value
          html += `<div style="display:flex;align-items:center;gap:6px;margin:2px 0">
            ${p.marker}<span>${p.seriesName}：</span><span style="font-weight:600">${val}${unit}</span></div>`
        })
        return html
      }
    },
    legend: {
      top: 0,
      textStyle: { fontSize: 11, color: '#64748b' },
      itemWidth: 14,
      itemHeight: 8,
      itemGap: 20
    },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '14%', containLabel: true },
    xAxis: {
      type: 'category',
      data: monthLabels,
      axisLabel: { color: '#64748b', fontSize: 11 },
      axisLine: { lineStyle: { color: '#e2e8f0' } },
      axisTick: { show: false }
    },
    yAxis: [
      {
        type: 'value',
        name: '数量(项)',
        nameTextStyle: { color: '#94a3b8', fontSize: 10 },
        axisLabel: { color: '#94a3b8', fontSize: 10 },
        splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } }
      },
      {
        type: 'value',
        name: '价值(元)',
        nameTextStyle: { color: '#94a3b8', fontSize: 10 },
        axisLabel: {
          color: '#94a3b8',
          fontSize: 10,
          formatter: (v: number) => v >= 10000 ? `${(v / 10000).toFixed(0)}万` : String(v)
        },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '新增数量',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: { color: '#3b82f6' },
        lineStyle: { width: 2.5 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(59,130,246,0.15)' },
              { offset: 1, color: 'rgba(59,130,246,0.01)' }
            ]
          }
        },
        data: trendData.newCountArr
      },
      {
        name: '领用数量',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: { color: '#10b981' },
        lineStyle: { width: 2.5 },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(16,185,129,0.15)' },
              { offset: 1, color: 'rgba(16,185,129,0.01)' }
            ]
          }
        },
        data: trendData.reqCountArr
      },
      {
        name: '新增价值',
        type: 'bar',
        yAxisIndex: 1,
        barWidth: '28%',
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#f59e0b' },
              { offset: 1, color: '#fbbf24' }
            ]
          }
        },
        data: trendData.newValueArr
      }
    ]
  }), [monthLabels, trendData])

  const pieOption = useMemo(() => ({
    tooltip: { trigger: 'item', formatter: (p: any) => `${p.name}<br/>数量：${p.value}项<br/>占比：${p.percent}%` },
    legend: { bottom: 0, type: 'scroll', textStyle: { fontSize: 11, color: '#64748b' } },
    color: ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899', '#6366f1'],
    series: [{
      type: 'pie',
      radius: ['42%', '68%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 3 },
      label: { show: true, fontSize: 11, color: '#475569', formatter: (p: any) => p.data.type === 'value' ? `${p.value}万` : '{d}%' },
      labelLine: { length: 12, length2: 8 },
      data: currentStats.filter(s => s.count > 0).map(s => ({
        name: s.name,
        value: activeTab === 'department' ? s.count : s.count,
        amount: s.value,
        type: 'percent'
      }))
    }]
  }), [currentStats, activeTab])

  const barOption = useMemo(() => ({
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any[]) => {
        const d = currentStats[params[0].dataIndex]
        return `${d.name}<br/>
          资产数量：${d.count}项<br/>
          总价值：${formatCurrency(d.value)}<br/>
          平均单价：${formatCurrency(d.avgPrice)}`
      }
    },
    grid: { left: '3%', right: '4%', bottom: '3%', top: '8%', containLabel: true },
    xAxis: {
      type: 'category',
      data: currentStats.map(s => s.name.length > 5 ? s.name.slice(0, 5) + '…' : s.name),
      axisLabel: { color: '#64748b', fontSize: 11, interval: 0 },
      axisLine: { lineStyle: { color: '#e2e8f0' } },
      axisTick: { show: false }
    },
    yAxis: {
      type: 'value',
      name: '价值(万元)',
      nameTextStyle: { color: '#94a3b8', fontSize: 10 },
      axisLabel: { color: '#94a3b8', fontSize: 10, formatter: (v: number) => (v / 10000).toFixed(0) },
      splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } }
    },
    series: [{
      type: 'bar',
      data: currentStats.map((s, idx) => ({
        value: s.value,
        itemStyle: {
          borderRadius: [8, 8, 0, 0],
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: ['#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899'][idx % 7] },
              { offset: 1, color: ['#60a5fa', '#22d3ee', '#34d399', '#fbbf24', '#a78bfa', '#f87171', '#f472b6'][idx % 7] }
            ]
          }
        }
      })),
      barWidth: '48%',
      label: {
        show: true,
        position: 'top',
        formatter: (p: any) => `${(p.value / 10000).toFixed(1)}万`,
        color: '#475569',
        fontSize: 10,
        fontWeight: 600
      }
    }]
  }), [currentStats])

  const statusChartOption = useMemo(() => ({
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { orient: 'vertical', left: 0, top: 'center', textStyle: { fontSize: 11, color: '#64748b' } },
    color: ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#64748b'],
    series: [{
      type: 'pie',
      radius: '65%',
      center: ['68%', '50%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, fontSize: 11, color: '#475569', formatter: '{c}\n{d}%' },
      labelLine: { length: 10, length2: 6 },
      data: [
        { name: '在库', value: stats.inStockCount },
        { name: '使用中', value: stats.inUseCount },
        { name: '已预留', value: stats.reservedCount },
        { name: '维修中', value: stats.repairingCount },
        { name: '已报废', value: stats.scrappedCount }
      ].filter(d => d.value > 0)
    }]
  }), [stats])

  const top10ByValue = useMemo(() => {
    return [...assets]
      .sort((a, b) => b.price - a.price)
      .slice(0, 10)
      .map(a => ({
        ...a,
        deptName: deptMap.get(a.departmentId) || '-'
      }))
  }, [assets, deptMap])

  const handleExportTrend = () => {
    exportTrendSummaryToExcel(monthLabels, trendData, {
      trendFilter,
      trendValue,
      departments,
      categories
    })
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="资产总数"
          value={stats.totalCount}
          description="全部在册"
          icon={<Package size={20} />}
          gradient="from-blue-500 to-blue-600"
        />
        <StatCard
          title="部门数量"
          value={departments.length}
          description="使用部门"
          icon={<Users size={20} />}
          gradient="from-cyan-500 to-sky-600"
        />
        <StatCard
          title="资产类别"
          value={categories.length}
          description="分类管理"
          icon={<Tags size={20} />}
          gradient="from-violet-500 to-purple-600"
        />
        <StatCard
          title="总账面价值"
          value={formatCurrency(stats.totalValue)}
          description={`平均单价 ${formatCurrency(Math.round(stats.totalValue / (stats.totalCount || 1)))}`}
          icon={<TrendingUp size={20} />}
          gradient="from-emerald-500 to-teal-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                <BarChart3 size={18} className="text-blue-600" />
                {activeTab === 'department' ? '各部门资产价值' : '各类别资产价值'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">按总价值排序</p>
            </div>
            <div className="flex gap-1 bg-slate-50 rounded-xl p-1">
              <button
                onClick={() => setActiveTab('department')}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-all ${
                  activeTab === 'department' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                按部门
              </button>
              <button
                onClick={() => setActiveTab('category')}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-all ${
                  activeTab === 'category' ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                按类别
              </button>
            </div>
          </div>
          <ReactECharts option={barOption} style={{ height: 340 }} />
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2 mb-5">
            <PieChart size={18} className="text-violet-600" />
            {activeTab === 'department' ? '部门数量占比' : '类别数量占比'}
          </h3>
          <ReactECharts option={pieOption} style={{ height: 340 }} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2 mb-5">
            <PieChart size={18} className="text-emerald-600" />
            资产状态分布
          </h3>
          <ReactECharts option={statusChartOption} style={{ height: 300 }} />
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
          <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2 mb-4">
            <ListOrdered size={18} className="text-amber-600" />
            资产价值TOP10
          </h3>
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
            {top10ByValue.map((a, idx) => (
              <div
                key={a.id}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50/70 transition-colors group"
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                  idx === 0 ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white'
                    : idx === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-white'
                      : idx === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-700 text-white'
                        : 'bg-slate-100 text-slate-500'
                }`}>
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-700 truncate group-hover:text-blue-700 transition-colors">
                    {a.name}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                    <span className="font-mono">{a.code}</span>
                    <span className="text-slate-300">·</span>
                    <span>{a.deptName}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-bold text-slate-800 tabular-nums">{formatCurrency(a.price)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
            <Calendar size={18} className="text-blue-600" />
            月度新增与领用趋势
          </h3>
          <div className="flex items-center gap-3">
            <div className="flex gap-1 bg-slate-50 rounded-xl p-1">
              <button
                onClick={() => { setTrendFilter('all'); setTrendValue('all') }}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-all ${
                  trendFilter === 'all' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                全部
              </button>
              <button
                onClick={() => { setTrendFilter('department'); setTrendValue('all') }}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-all ${
                  trendFilter === 'department' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                按部门
              </button>
              <button
                onClick={() => { setTrendFilter('category'); setTrendValue('all') }}
                className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-all ${
                  trendFilter === 'category' ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                按类别
              </button>
            </div>
            {trendFilter === 'department' && (
              <select
                value={trendValue}
                onChange={e => setTrendValue(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              >
                <option value="all">全部部门</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            )}
            {trendFilter === 'category' && (
              <select
                value={trendValue}
                onChange={e => setTrendValue(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              >
                <option value="all">全部类别</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}
            <button
              onClick={handleExportTrend}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
            >
              <Download size={14} />
              导出汇总
            </button>
          </div>
        </div>
        <ReactECharts option={trendOption} style={{ height: 360 }} />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-blue-50/50 via-white to-violet-50/30">
          <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
            <ListOrdered size={18} className="text-blue-600" />
            {activeTab === 'department' ? '部门统计明细' : '类别统计明细'}
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">排名</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  {activeTab === 'department' ? '部门名称' : '类别名称'}
                </th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">资产数量</th>
                <th className="px-5 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">占比</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">总价值</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">价值占比</th>
                <th className="px-5 py-3 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">平均单价</th>
                {activeTab === 'department' && (
                  <>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">在库</th>
                    <th className="px-5 py-3 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">使用中</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentStats.map((s, idx) => {
                const countPercent = stats.totalCount > 0 ? (s.count / stats.totalCount * 100).toFixed(1) : '0'
                const valuePercent = stats.totalValue > 0 ? (s.value / stats.totalValue * 100).toFixed(1) : '0'
                return (
                  <tr key={s.name} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded text-xs font-bold ${
                        idx === 0 ? 'bg-amber-100 text-amber-700'
                          : idx === 1 ? 'bg-slate-100 text-slate-700'
                            : idx === 2 ? 'bg-orange-100 text-orange-700'
                              : 'bg-slate-50 text-slate-500'
                      }`}>
                        {idx + 1}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-700">{s.name}</td>
                    <td className="px-5 py-3 text-center text-sm font-semibold text-slate-700 tabular-nums">{s.count}</td>
                    <td className="px-5 py-3 text-center">
                      <div className="inline-flex items-center gap-2 min-w-[80px]">
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-500"
                            style={{ width: `${countPercent}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-600 tabular-nums">{countPercent}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right text-sm font-bold text-slate-800 tabular-nums">{formatCurrency(s.value)}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-2 min-w-[80px] justify-end">
                        <span className="text-xs font-medium text-slate-600 tabular-nums">{valuePercent}%</span>
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500 ml-auto"
                            style={{ width: `${valuePercent}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right text-sm text-slate-600 tabular-nums">{formatCurrency(s.avgPrice)}</td>
                    {activeTab === 'department' && (
                      <>
                        <td className="px-5 py-3 text-center">
                          <span className="px-2 py-0.5 text-[11px] rounded bg-emerald-50 text-emerald-700 font-medium">
                            {(s as any).inStock}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span className="px-2 py-0.5 text-[11px] rounded bg-blue-50 text-blue-700 font-medium">
                            {(s as any).inUse}
                          </span>
                        </td>
                      </>
                    )}
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-200">
                <td className="px-5 py-3" colSpan={2}>
                  <span className="text-sm font-bold text-slate-700">合计</span>
                </td>
                <td className="px-5 py-3 text-center text-sm font-bold text-slate-800 tabular-nums">{stats.totalCount}</td>
                <td className="px-5 py-3 text-center text-sm font-bold text-slate-700">100%</td>
                <td className="px-5 py-3 text-right text-sm font-bold text-slate-800 tabular-nums">{formatCurrency(stats.totalValue)}</td>
                <td className="px-5 py-3 text-right text-sm font-bold text-slate-700">100%</td>
                <td className="px-5 py-3 text-right text-sm font-bold text-slate-700 tabular-nums">
                  {formatCurrency(Math.round(stats.totalValue / (stats.totalCount || 1)))}
                </td>
                {activeTab === 'department' && (
                  <>
                    <td className="px-5 py-3 text-center text-sm font-bold text-emerald-700">{stats.inStockCount}</td>
                    <td className="px-5 py-3 text-center text-sm font-bold text-blue-700">{stats.inUseCount}</td>
                  </>
                )}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
