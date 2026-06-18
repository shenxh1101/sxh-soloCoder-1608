import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ClipboardList, Clock, Users, CheckCircle2,
  XCircle, RotateCcw, Package, AlertTriangle, Calendar
} from 'lucide-react'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import { useAssetStore } from '../../store/useAssetStore'
import { useRequisitionStore } from '../../store/useRequisitionStore'
import { useSystemStore } from '../../store/useSystemStore'
import {
  formatCurrency, formatDate, formatDateTime,
  getRequisitionStatusColor, getRequisitionStatusText
} from '../../utils/format'
import type { RequisitionFormData } from '../../types'

export default function RequisitionList() {
  const navigate = useNavigate()

  const assets = useAssetStore(s => s.assets)
  const departments = useAssetStore(s => s.departments)
  const categories = useAssetStore(s => s.categories)
  const users = useAssetStore(s => s.users)
  const requisitions = useRequisitionStore(s => s.requisitions)
  const addRequisition = useRequisitionStore(s => s.addRequisition)
  const returnRequisition = useRequisitionStore(s => s.returnRequisition)
  const currentUserId = useSystemStore(s => s.currentUserId)
  const currentRole = useSystemStore(s => s.currentRole)

  const [activeTab, setActiveTab] = useState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED'>('all')
  const [showReqModal, setShowReqModal] = useState(false)
  const [showReturnModal, setShowReturnModal] = useState(false)
  const [returnTarget, setReturnTarget] = useState<string | null>(null)
  const [returnRemark, setReturnRemark] = useState('')
  const [reqForm, setReqForm] = useState<RequisitionFormData>({
    assetId: '',
    purpose: '',
    expectedReturnDate: ''
  })
  const [submitError, setSubmitError] = useState('')

  const currentUser = useMemo(() => users.find(u => u.id === currentUserId), [users, currentUserId])
  const inStockAssets = useMemo(() => assets.filter(a => a.status === 'IN_STOCK'), [assets])

  const deptMap = useMemo(() => new Map<string, string>(departments.map(d => [d.id, d.name])), [departments])
  const catMap = useMemo(() => new Map<string, string>(categories.map(c => [c.id, c.name])), [categories])
  const userMap = useMemo(() => new Map<string, { name: string }>(users.map(u => [u.id, { name: u.name }])), [users])

  const baseReqs = useMemo(() => {
    const enriched = requisitions.map(r => ({
      ...r,
      asset: assets.find(a => a.id === r.assetId),
      applicant: userMap.get(r.applicantId),
      approver: r.approverId ? userMap.get(r.approverId) : null
    }))
    if (currentRole === 'EMPLOYEE') {
      return enriched.filter(r => r.applicantId === currentUserId)
    }
    return enriched
  }, [requisitions, assets, userMap, currentRole, currentUserId])

  const enrichedReqs = useMemo(() => {
    if (activeTab !== 'all') {
      return baseReqs.filter(r => r.status === activeTab)
    }
    return baseReqs
  }, [baseReqs, activeTab])

  const tabStats = useMemo(() => ({
    all: baseReqs.length,
    PENDING: baseReqs.filter(r => r.status === 'PENDING').length,
    APPROVED: baseReqs.filter(r => r.status === 'APPROVED').length,
    REJECTED: baseReqs.filter(r => r.status === 'REJECTED').length,
    RETURNED: baseReqs.filter(r => r.status === 'RETURNED').length
  }), [baseReqs])

  const handleSubmitReq = () => {
    setSubmitError('')
    if (!reqForm.assetId) { setSubmitError('请选择要领用的资产'); return }
    if (!reqForm.purpose.trim()) { setSubmitError('请填写领用用途'); return }
    if (!reqForm.expectedReturnDate) { setSubmitError('请选择预计归还日期'); return }
    const result = addRequisition(reqForm, currentUserId)
    if (!result) {
      setSubmitError('该资产已被其他人申请或当前不可领用，请选择其他资产')
      return
    }
    setShowReqModal(false)
    setReqForm({ assetId: '', purpose: '', expectedReturnDate: '' })
  }

  const handleReturn = () => {
    if (returnTarget) {
      returnRequisition(returnTarget, returnRemark)
      setShowReturnModal(false)
      setReturnTarget(null)
      setReturnRemark('')
    }
  }

  const reqVariantMap: Record<string, 'success' | 'info' | 'warning' | 'danger'> = {
    RETURNED: 'success',
    APPROVED: 'info',
    PENDING: 'warning',
    REJECTED: 'danger'
  }

  const tabs = [
    { key: 'all' as const, label: '全部', icon: ClipboardList },
    { key: 'PENDING' as const, label: '待审批', icon: Clock },
    { key: 'APPROVED' as const, label: '使用中', icon: CheckCircle2 },
    { key: 'REJECTED' as const, label: '已驳回', icon: XCircle },
    { key: 'RETURNED' as const, label: '已归还', icon: RotateCcw }
  ]

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowLeft size={16} /> 返回
        </button>
        {inStockAssets.length > 0 && (
          <button
            onClick={() => setShowReqModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium hover:shadow-lg hover:shadow-blue-500/30 transition-all"
          >
            <Package size={16} /> 申请领用
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
        <div className="border-b border-slate-100 px-4">
          <nav className="flex gap-1 overflow-x-auto py-2">
            {tabs.map(tab => {
              const Icon = tab.icon
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    active
                      ? 'bg-blue-50 text-blue-700 shadow-sm'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                  }`}
                >
                  <Icon size={14} />
                  {tab.label}
                  <span className={`px-1.5 py-0.5 text-[10px] rounded-full ${
                    active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {tabStats[tab.key]}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="divide-y divide-slate-100">
          {enrichedReqs.length === 0 ? (
            <div className="py-20 flex flex-col items-center gap-3 text-slate-400">
              <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center">
                <ClipboardList size={32} className="text-slate-200" />
              </div>
              <p className="text-sm">暂无领用记录</p>
              {inStockAssets.length > 0 && (
                <button
                  onClick={() => setShowReqModal(true)}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  立即申请领用 →
                </button>
              )}
            </div>
          ) : (
            enrichedReqs.map(req => (
              <div key={req.id} className="p-5 hover:bg-slate-50/50 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1 flex gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center shrink-0">
                      <Package size={20} className="text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="text-sm font-semibold text-slate-800">
                          {req.asset?.name || '-'}
                        </h3>
                        <span className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 text-slate-500 font-mono">
                          {req.asset?.code}
                        </span>
                        <StatusBadge variant={reqVariantMap[req.status] || 'default'}>
                          {getRequisitionStatusText(req.status)}
                        </StatusBadge>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1.5 text-xs">
                        <div className="flex items-center gap-1.5">
                          <Users size={11} className="text-slate-400" />
                          <span className="text-slate-500">申请人：</span>
                          <span className="text-slate-700">{req.applicant?.name || '-'}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar size={11} className="text-slate-400" />
                          <span className="text-slate-500">申请时间：</span>
                          <span className="text-slate-700">{formatDateTime(req.applyTime)}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock size={11} className="text-slate-400" />
                          <span className="text-slate-500">预计归还：</span>
                          <span className="text-slate-700">{formatDate(req.expectedReturnDate)}</span>
                        </div>
                        {req.approver && (
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 size={11} className="text-slate-400" />
                            <span className="text-slate-500">审批人：</span>
                            <span className="text-slate-700">{req.approver.name}</span>
                          </div>
                        )}
                      </div>
                      <div className="mt-3 p-3 rounded-xl bg-slate-50/70 border border-slate-100">
                        <div className="text-xs text-slate-500 mb-1">领用用途：</div>
                        <div className="text-sm text-slate-700">{req.purpose}</div>
                      </div>
                      {(req.rejectReason || req.returnRemark || req.actualReturnDate) && (
                        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                          {req.rejectReason && (
                            <div className="p-3 rounded-xl bg-red-50 border border-red-100">
                              <div className="flex items-center gap-1.5 text-xs text-red-500 mb-1">
                                <XCircle size={11} /> 驳回原因：
                              </div>
                              <div className="text-sm text-red-700">{req.rejectReason}</div>
                            </div>
                          )}
                          {req.actualReturnDate && (
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                              <div className="flex items-center gap-1.5 text-xs text-emerald-600 mb-1">
                                <RotateCcw size={11} /> 归还信息：
                              </div>
                              <div className="text-xs text-slate-500">时间：{formatDateTime(req.actualReturnDate)}</div>
                              {req.returnRemark && (
                                <div className="text-sm text-emerald-700 mt-1">备注：{req.returnRemark}</div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {req.status === 'APPROVED' && req.applicantId === currentUserId && (
                    <div className="lg:self-center shrink-0">
                      <button
                        onClick={() => { setReturnTarget(req.id); setShowReturnModal(true) }}
                        className="flex items-center gap-2 px-4 py-2 text-sm rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors font-medium"
                      >
                        <RotateCcw size={14} /> 归还资产
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Modal
        isOpen={showReqModal}
        onClose={() => setShowReqModal(false)}
        title="申请领用资产"
        size="md"
        footer={
          <>
            <button
              onClick={() => setShowReqModal(false)}
              className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleSubmitReq}
              className="px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium hover:shadow-lg hover:shadow-blue-500/30 transition-all"
            >
              提交申请
            </button>
          </>
        }
      >
        {submitError && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600 flex items-start gap-2">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            {submitError}
          </div>
        )}
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              选择资产 <span className="text-red-500">*</span>
            </label>
            <select
              value={reqForm.assetId}
              onChange={e => setReqForm(prev => ({ ...prev, assetId: e.target.value }))}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
            >
              <option value="">请选择在库资产</option>
              {inStockAssets.map(asset => (
                <option key={asset.id} value={asset.id}>
                  [{asset.code}] {asset.name} - {deptMap.get(asset.departmentId)}
                </option>
              ))}
            </select>
            {reqForm.assetId && (
              <div className="mt-2 p-3 rounded-xl bg-blue-50/50 border border-blue-100 text-xs space-y-1">
                {(() => {
                  const a = assets.find(x => x.id === reqForm.assetId)
                  if (!a) return null
                  return (
                    <>
                      <div className="flex justify-between"><span className="text-slate-500">规格型号：</span><span className="text-slate-700">{a.specModel || '-'}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">资产类别：</span><span className="text-slate-700">{catMap.get(a.categoryId)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">存放地点：</span><span className="text-slate-700">{a.location}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">保管人：</span><span className="text-slate-700">{a.custodian}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">价格：</span><span className="text-slate-700 font-semibold">{formatCurrency(a.price)}</span></div>
                    </>
                  )
                })()}
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              领用用途 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reqForm.purpose}
              onChange={e => setReqForm(prev => ({ ...prev, purpose: e.target.value }))}
              rows={3}
              placeholder="请详细说明领用用途..."
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              预计归还日期 <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={reqForm.expectedReturnDate}
              onChange={e => setReqForm(prev => ({ ...prev, expectedReturnDate: e.target.value }))}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
            />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        title="归还资产"
        footer={
          <>
            <button
              onClick={() => setShowReturnModal(false)}
              className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleReturn}
              className="px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-medium hover:shadow-lg hover:shadow-emerald-500/30 transition-all"
            >
              确认归还
            </button>
          </>
        }
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            归还备注
          </label>
          <textarea
            value={returnRemark}
            onChange={e => setReturnRemark(e.target.value)}
            rows={3}
            placeholder="描述资产归还状态，如完好、有损坏等..."
            className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 outline-none resize-none"
          />
        </div>
      </Modal>
    </div>
  )
}
