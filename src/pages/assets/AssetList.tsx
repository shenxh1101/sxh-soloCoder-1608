import { useState, useMemo, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Search, Plus, Filter, ChevronLeft, ChevronRight,
  Edit2, Trash2, Eye, Download, Package, AlertCircle
} from 'lucide-react'
import StatusBadge from '../../components/StatusBadge'
import Modal from '../../components/Modal'
import { useAssetStore } from '../../store/useAssetStore'
import { useRequisitionStore } from '../../store/useRequisitionStore'
import { useSystemStore } from '../../store/useSystemStore'
import { exportAssetsToExcel } from '../../utils/export'
import { formatCurrency, formatDate, getAssetStatusColor, getAssetStatusText } from '../../utils/format'
import type { Asset } from '../../types'

const PAGE_SIZE = 8

export default function AssetList() {
  const navigate = useNavigate()
  const assets = useAssetStore(s => s.assets)
  const departments = useAssetStore(s => s.departments)
  const categories = useAssetStore(s => s.categories)
  const users = useAssetStore(s => s.users)
  const deleteAsset = useAssetStore(s => s.deleteAsset)
  const requisitions = useRequisitionStore(s => s.requisitions)
  const currentRole = useSystemStore(s => s.currentRole)

  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [page, setPage] = useState(1)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null)

  const filtered = useMemo(() => {
    let result = [...assets]
    if (keyword) {
      const kw = keyword.toLowerCase()
      result = result.filter(a =>
        a.name.toLowerCase().includes(kw) ||
        a.code.toLowerCase().includes(kw) ||
        a.custodian.toLowerCase().includes(kw) ||
        (a.specModel && a.specModel.toLowerCase().includes(kw))
      )
    }
    if (statusFilter) result = result.filter(a => a.status === statusFilter)
    if (deptFilter) result = result.filter(a => a.departmentId === deptFilter)
    if (catFilter) result = result.filter(a => a.categoryId === catFilter)
    return result
  }, [keyword, statusFilter, deptFilter, catFilter, assets])

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const pageData = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    setPage(1)
  }, [keyword, statusFilter, deptFilter, catFilter])

  const deptMap = useMemo(() => new Map<string, string>(departments.map(d => [d.id, d.name])), [departments])
  const catMap = useMemo(() => new Map<string, string>(categories.map(c => [c.id, c.name])), [categories])

  const handleExport = () => {
    exportAssetsToExcel(filtered, departments, categories, requisitions, users, `资产台账_${new Date().toLocaleDateString('zh-CN')}.xlsx`)
  }

  const handleDelete = () => {
    if (deleteTarget) {
      deleteAsset(deleteTarget.id)
      setShowDeleteModal(false)
      setDeleteTarget(null)
    }
  }

  const canEdit = currentRole === 'ADMIN' || currentRole === 'SYSTEM_ADMIN'

  const statusVariantMap: Record<string, 'success' | 'info' | 'warning' | 'neutral'> = {
    IN_STOCK: 'success',
    IN_USE: 'info',
    REPAIRING: 'warning',
    SCRAPPED: 'neutral'
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div className="flex-1 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                placeholder="搜索资产名称、编号、保管人、型号..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
            <button className="flex items-center justify-center gap-2 px-4 py-2.5 text-sm rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors text-slate-600">
              <Filter size={16} /> 高级筛选
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors text-slate-600"
            >
              <Download size={16} /> 导出
            </button>
            {canEdit && (
              <button
                onClick={() => navigate('/assets/new')}
                className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium hover:shadow-lg hover:shadow-blue-500/30 transition-all"
              >
                <Plus size={16} /> 登记资产
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pb-4 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">状态：</span>
            <div className="flex gap-1">
              {[
                { value: '', label: '全部' },
                { value: 'IN_STOCK', label: '在库' },
                { value: 'RESERVED', label: '已预留' },
                { value: 'IN_USE', label: '使用中' },
                { value: 'REPAIRING', label: '维修中' },
                { value: 'SCRAPPED', label: '已报废' }
              ].map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setStatusFilter(opt.value)}
                  className={`px-3 py-1.5 text-xs rounded-lg transition-all ${
                    statusFilter === opt.value
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <select
            value={deptFilter}
            onChange={e => setDeptFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-600 focus:border-blue-400 outline-none"
          >
            <option value="">全部部门</option>
            {departments.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>

          <select
            value={catFilter}
            onChange={e => setCatFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-600 focus:border-blue-400 outline-none"
          >
            <option value="">全部类别</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-500">
          共 <span className="font-semibold text-slate-700">{filtered.length}</span> 条资产记录
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-slate-50 to-blue-50/30 border-b border-slate-100">
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">资产信息</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">类别/部门</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">保管人</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">存放地点</th>
                <th className="px-5 py-3.5 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">价格</th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">购买日期</th>
                <th className="px-5 py-3.5 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">状态</th>
                <th className="px-5 py-3.5 text-center text-xs font-semibold text-slate-600 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageData.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="py-16 flex flex-col items-center gap-3 text-slate-400">
                      <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center">
                        <Package size={32} className="text-slate-200" />
                      </div>
                      <p className="text-sm">暂无匹配的资产记录</p>
                    </div>
                  </td>
                </tr>
              ) : (
                pageData.map(asset => (
                  <tr key={asset.id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="px-5 py-4">
                      <Link to={`/assets/${asset.id}`} className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <Package size={18} className="text-blue-600" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-700 truncate max-w-[200px] group-hover:text-blue-700">
                            {asset.name}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                            <span className="font-mono">{asset.code}</span>
                            {asset.specModel && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span>{asset.specModel}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      <div className="space-y-1">
                        <div className="text-xs text-slate-600">
                          <span className="text-slate-400">类别：</span>{catMap.get(asset.categoryId)}
                        </div>
                        <div className="text-xs text-slate-600">
                          <span className="text-slate-400">部门：</span>{deptMap.get(asset.departmentId)}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-slate-700">{asset.custodian}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-xs text-slate-600">{asset.location}</span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span className="text-sm font-semibold text-slate-700 tabular-nums">
                        {formatCurrency(asset.price)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-xs text-slate-600">{formatDate(asset.purchaseDate)}</span>
                    </td>
                    <td className="px-5 py-4 text-center">
                      <StatusBadge variant={statusVariantMap[asset.status] || 'default'}>
                        {getAssetStatusText(asset.status)}
                      </StatusBadge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-1">
                        <Link
                          to={`/assets/${asset.id}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                          title="查看详情"
                        >
                          <Eye size={14} />
                        </Link>
                        {canEdit && asset.status !== 'SCRAPPED' && (
                          <Link
                            to={`/assets/${asset.id}?edit=true`}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition-colors"
                            title="编辑"
                          >
                            <Edit2 size={14} />
                          </Link>
                        )}
                        {canEdit && (
                          <button
                            onClick={() => { setDeleteTarget(asset); setShowDeleteModal(true) }}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                            title="删除"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100 bg-slate-50/50">
            <span className="text-xs text-slate-500">
              第 {page} / {totalPages} 页，共 {filtered.length} 条
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={14} />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum: number
                if (totalPages <= 5) {
                  pageNum = i + 1
                } else if (page <= 3) {
                  pageNum = i + 1
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i
                } else {
                  pageNum = page - 2 + i
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${
                      page === pageNum
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white border border-slate-200'
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              })}
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="确认删除"
        footer={
          <>
            <button
              onClick={() => setShowDeleteModal(false)}
              className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleDelete}
              className="px-4 py-2 text-sm rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors"
            >
              确认删除
            </button>
          </>
        }
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center shrink-0">
            <AlertCircle className="text-red-500" size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-700 mb-1">
              确定要删除资产 <strong className="text-slate-800">{deleteTarget?.name}</strong> 吗？
            </p>
            <p className="text-xs text-slate-500">
              资产编号：{deleteTarget?.code}，删除后将无法恢复，请谨慎操作。
            </p>
          </div>
        </div>
      </Modal>
    </div>
  )
}
