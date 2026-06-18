import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Clock, CheckCircle2, XCircle, Package,
  Users, Calendar, MessageSquare, AlertTriangle, ClipboardCheck
} from 'lucide-react'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import { useRequisitionStore } from '../../store/useRequisitionStore'
import { useAssetStore } from '../../store/useAssetStore'
import { useSystemStore } from '../../store/useSystemStore'
import { formatDateTime, formatDate } from '../../utils/format'
import type { Requisition } from '../../types'

export default function ApproveList() {
  const navigate = useNavigate()

  const assets = useAssetStore(s => s.assets)
  const users = useAssetStore(s => s.users)
  const departments = useAssetStore(s => s.departments)
  const requisitions = useRequisitionStore(s => s.requisitions)
  const approveRequisition = useRequisitionStore(s => s.approveRequisition)
  const rejectRequisition = useRequisitionStore(s => s.rejectRequisition)
  const currentRole = useSystemStore(s => s.currentRole)
  const currentUserId = useSystemStore(s => s.currentUserId)

  const [activeTab, setActiveTab] = useState<'pending' | 'approved' | 'rejected'>('pending')
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [rejectTarget, setRejectTarget] = useState<any | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const currentUser = useMemo(() => users.find(u => u.id === currentUserId), [users, currentUserId])

  const allReqs = useMemo(() => {
    const enriched = requisitions.map(r => ({
      ...r,
      asset: assets.find(a => a.id === r.assetId),
      applicant: users.find(u => u.id === r.applicantId),
      approver: r.approverId ? users.find(u => u.id === r.approverId) : null
    }))
    if (currentRole === 'MANAGER') {
      const deptUserIds = users
        .filter(u => u.departmentId === currentUser?.departmentId)
        .map(u => u.id)
      return enriched.filter(r => deptUserIds.includes(r.applicantId))
    }
    return enriched
  }, [requisitions, assets, users, currentRole, currentUser])

  const filteredReqs = useMemo(() => {
    if (activeTab === 'pending') return allReqs.filter(r => r.status === 'PENDING')
    if (activeTab === 'approved') return allReqs.filter(r => r.status === 'APPROVED')
    return allReqs.filter(r => r.status === 'REJECTED')
  }, [allReqs, activeTab])

  const stats = useMemo(() => ({
    pending: allReqs.filter(r => r.status === 'PENDING').length,
    approved: allReqs.filter(r => r.status === 'APPROVED').length,
    rejected: allReqs.filter(r => r.status === 'REJECTED').length
  }), [allReqs])

  const handleApprove = (req: Requisition) => {
    approveRequisition(req.id, currentUserId)
  }

  const handleConfirmReject = () => {
    if (rejectTarget && rejectReason.trim()) {
      rejectRequisition(rejectTarget.id, currentUserId, rejectReason)
      setShowRejectModal(false)
      setRejectTarget(null)
      setRejectReason('')
    }
  }

  const canApprove = currentRole === 'MANAGER' || currentRole === 'ADMIN' || currentRole === 'SYSTEM_ADMIN'

  const tabs = [
    { key: 'pending' as const, label: '待审批', icon: Clock, color: 'amber' },
    { key: 'approved' as const, label: '已通过', icon: CheckCircle2, color: 'blue' },
    { key: 'rejected' as const, label: '已驳回', icon: XCircle, color: 'red' }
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
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
        <div className="border-b border-slate-100 px-4">
          <nav className="flex gap-1 overflow-x-auto py-2">
            {tabs.map(tab => {
              const Icon = tab.icon
              const active = activeTab === tab.key
              const count = tab.key === 'pending' ? stats.pending : tab.key === 'approved' ? stats.approved : stats.rejected
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                    active
                      ? (tab.color === 'amber' ? 'bg-amber-50 text-amber-700' : tab.color === 'blue' ? 'bg-blue-50 text-blue-700' : 'bg-red-50 text-red-700')
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
                  }`}
                >
                  <Icon size={14} />
                  {tab.label}
                  <span className={`px-1.5 py-0.5 text-[10px] rounded-full font-medium ${
                    active
                      ? (tab.color === 'amber' ? 'bg-amber-500 text-white' : tab.color === 'blue' ? 'bg-blue-600 text-white' : 'bg-red-500 text-white')
                      : 'bg-slate-100 text-slate-500'
                  }`}>
                    {count}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredReqs.length === 0 ? (
            <div className="py-20 flex flex-col items-center gap-3 text-slate-400">
              <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center">
                <ClipboardCheck size={32} className="text-slate-200" />
              </div>
              <p className="text-sm">
                {activeTab === 'pending' ? '暂无待审批申请' : activeTab === 'approved' ? '暂无已通过记录' : '暂无已驳回记录'}
              </p>
            </div>
          ) : (
            filteredReqs.map(req => (
              <div key={req.id} className="p-5 hover:bg-slate-50/50 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1 flex gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      req.status === 'PENDING' ? 'bg-gradient-to-br from-amber-50 to-orange-50'
                        : req.status === 'APPROVED' ? 'bg-gradient-to-br from-blue-50 to-cyan-50'
                          : 'bg-gradient-to-br from-red-50 to-pink-50'
                    }`}>
                      <Package size={20} className={
                        req.status === 'PENDING' ? 'text-amber-600'
                          : req.status === 'APPROVED' ? 'text-blue-600'
                            : 'text-red-600'
                      } />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h3 className="text-sm font-semibold text-slate-800">{req.asset?.name || '-'}</h3>
                        <span className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 text-slate-500 font-mono">
                          {req.asset?.code}
                        </span>
                        <StatusBadge variant={
                          req.status === 'PENDING' ? 'warning' : req.status === 'APPROVED' ? 'info' : 'danger'
                        }>
                          {req.status === 'PENDING' ? '待审批' : req.status === 'APPROVED' ? '已通过' : '已驳回'}
                        </StatusBadge>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1.5 text-xs mb-3">
                        <div className="flex items-center gap-1.5">
                          <Users size={11} className="text-slate-400" />
                          <span className="text-slate-500">申请人：</span>
                          <span className="text-slate-700 font-medium">{req.applicant?.name || '-'}</span>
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
                        {req.approveTime && (
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 size={11} className="text-slate-400" />
                            <span className="text-slate-500">处理时间：</span>
                            <span className="text-slate-700">{formatDateTime(req.approveTime)}</span>
                          </div>
                        )}
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50/70 border border-slate-100">
                        <div className="flex items-start gap-2">
                          <MessageSquare size={12} className="text-slate-400 mt-0.5 shrink-0" />
                          <div>
                            <div className="text-xs text-slate-500 mb-0.5">领用用途：</div>
                            <div className="text-sm text-slate-700">{req.purpose}</div>
                          </div>
                        </div>
                      </div>

                      {req.rejectReason && (
                        <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-100 flex items-start gap-2">
                          <AlertTriangle size={12} className="text-red-500 mt-0.5 shrink-0" />
                          <div>
                            <div className="text-xs text-red-500 mb-0.5">驳回原因：</div>
                            <div className="text-sm text-red-700">{req.rejectReason}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {req.status === 'PENDING' && canApprove && (
                    <div className="lg:self-center shrink-0 flex gap-2">
                      <button
                        onClick={() => { setRejectTarget(req); setShowRejectModal(true) }}
                        className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition-colors font-medium"
                      >
                        <XCircle size={14} /> 驳回
                      </button>
                      <button
                        onClick={() => handleApprove(req)}
                        className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium hover:shadow-lg hover:shadow-blue-500/30 transition-all"
                      >
                        <CheckCircle2 size={14} /> 通过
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
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="驳回领用申请"
        footer={
          <>
            <button
              onClick={() => setShowRejectModal(false)}
              className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleConfirmReject}
              disabled={!rejectReason.trim()}
              className="px-4 py-2 text-sm rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors disabled:opacity-60"
            >
              确认驳回
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-50 text-xs space-y-1">
            <div><span className="text-slate-500">资产：</span><span className="text-slate-700 font-medium">{rejectTarget?.asset?.name}</span></div>
            <div><span className="text-slate-500">申请人：</span><span className="text-slate-700 font-medium">{rejectTarget?.applicant?.name}</span></div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              驳回原因 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              rows={4}
              placeholder="请填写驳回原因，便于申请人了解情况..."
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-red-400 focus:ring-2 focus:ring-red-100 outline-none resize-none"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
