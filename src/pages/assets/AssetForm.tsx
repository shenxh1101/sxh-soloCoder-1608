import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft, Save, Package, Calendar, MapPin, Users,
  Tag, FileText, DollarSign, Box,
  History, UserCheck, RotateCcw, Edit3, FilePlus, AlertTriangle as AlertTriangleIcon
} from 'lucide-react'
import { useAssetStore } from '../../store/useAssetStore'
import { useSystemStore } from '../../store/useSystemStore'
import { useTimelineStore } from '../../store/useTimelineStore'
import { useRequisitionStore } from '../../store/useRequisitionStore'
import { formatDateTime } from '../../utils/format'
import type { AssetFormData } from '../../types'

const todayStr = new Date().toISOString().split('T')[0]

const initialForm: AssetFormData = {
  name: '',
  code: '',
  purchaseDate: todayStr,
  price: 0,
  location: '',
  departmentId: '',
  categoryId: '',
  custodian: '',
  specModel: '',
  description: ''
}

export default function AssetForm() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const isEdit = !!id
  const editMode = searchParams.get('edit') === 'true'
  const isViewMode = isEdit && !editMode

  const { departments, categories, assets, users, addAsset, updateAsset, getAssetById } = useAssetStore()
  const { currentRole } = useSystemStore()
  const canEdit = !isViewMode && (currentRole === 'ADMIN' || currentRole === 'SYSTEM_ADMIN' || !isEdit)

  const currentUserId = useSystemStore(s => s.currentUserId)
  const currentUser = useMemo(() => users.find(u => u.id === currentUserId), [users, currentUserId])
  const timelineEvents = useTimelineStore(s => s.events)
  const requisitions = useRequisitionStore(s => s.requisitions)

  const assetTimeline = useMemo(() => {
    if (!id) return []
    return timelineEvents
      .filter(e => e.assetId === id)
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
  }, [id, timelineEvents])

  const currentRequisition = useMemo(() => {
    if (!id) return null
    const asset = assets.find(a => a.id === id)
    if (!asset?.currentRequisitionId) return null
    const req = requisitions.find(r => r.id === asset.currentRequisitionId)
    if (!req) return null
    const applicant = users.find(u => u.id === req.applicantId)
    const approver = req.approverId ? users.find(u => u.id === req.approverId) : null
    return { ...req, applicantName: applicant?.name || '-', approverName: approver?.name || '-' }
  }, [id, assets, requisitions, users])

  const [form, setForm] = useState<AssetFormData>(initialForm)
  const [errors, setErrors] = useState<Partial<Record<keyof AssetFormData, string>>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isEdit) {
      const asset = getAssetById(id!)
      if (asset) {
        setForm({
          name: asset.name,
          code: asset.code,
          purchaseDate: asset.purchaseDate,
          price: asset.price,
          location: asset.location,
          departmentId: asset.departmentId,
          categoryId: asset.categoryId,
          custodian: asset.custodian,
          specModel: asset.specModel,
          description: asset.description
        })
      }
    } else {
      const assets = useAssetStore.getState().assets
      const nextNum = (assets.length + 1).toString().padStart(3, '0')
      setForm(prev => ({ ...prev, code: `AST-${new Date().getFullYear()}-${nextNum}` }))
    }
  }, [isEdit, id, getAssetById])

  const handleChange = (field: keyof AssetFormData, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  const validate = (): boolean => {
    const e: Partial<Record<keyof AssetFormData, string>> = {}
    if (!form.name.trim()) e.name = '请输入资产名称'
    if (!form.code.trim()) e.code = '请输入资产编号'
    if (!form.purchaseDate) e.purchaseDate = '请选择购买日期'
    if (form.price <= 0) e.price = '请输入正确的价格'
    if (!form.location.trim()) e.location = '请输入存放地点'
    if (!form.departmentId) e.departmentId = '请选择使用部门'
    if (!form.categoryId) e.categoryId = '请选择资产类别'
    if (!form.custodian.trim()) e.custodian = '请输入保管人'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    if (!canEdit) return

    setSaving(true)
    await new Promise(r => setTimeout(r, 300))

    if (isEdit) {
      updateAsset(id!, form, currentUserId, currentUser?.name)
    } else {
      addAsset(form, currentUserId, currentUser?.name)
    }
    setSaving(false)
    navigate('/assets')
  }

  const InputField = ({
    icon: Icon, label, field, type = 'text', placeholder, required, cols
  }: {
    icon: any; label: string; field: keyof AssetFormData; type?: string
    placeholder?: string; required?: boolean; cols?: string
  }) => (
    <div className={cols}>
      <label className="block text-xs font-medium text-slate-600 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <Icon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type={type}
          value={form[field] as any}
          onChange={e => handleChange(field, type === 'number' ? Number(e.target.value) : e.target.value)}
          placeholder={placeholder}
          disabled={!canEdit}
          className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border ${
            errors[field]
              ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100'
              : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100'
          } ${!canEdit ? 'bg-slate-50 text-slate-600' : 'bg-white'} outline-none transition-all disabled:cursor-not-allowed`}
        />
      </div>
      {errors[field] && <p className="mt-1 text-xs text-red-500">{errors[field]}</p>}
    </div>
  )

  const SelectField = ({
    icon: Icon, label, field, options, required, cols
  }: {
    icon: any; label: string; field: keyof AssetFormData
    options: { value: string; label: string }[]; required?: boolean; cols?: string
  }) => (
    <div className={cols}>
      <label className="block text-xs font-medium text-slate-600 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="relative">
        <Icon size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
        <select
          value={form[field] as string}
          onChange={e => handleChange(field, e.target.value)}
          disabled={!canEdit}
          className={`w-full pl-9 pr-8 py-2.5 text-sm rounded-xl border appearance-none ${
            errors[field]
              ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100'
              : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100'
          } ${!canEdit ? 'bg-slate-50 text-slate-600' : 'bg-white'} outline-none transition-all disabled:cursor-not-allowed`}
        >
          <option value="">请选择</option>
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
      {errors[field] && <p className="mt-1 text-xs text-red-500">{errors[field]}</p>}
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowLeft size={16} /> 返回
        </button>
        {isViewMode && (
          <button
            onClick={() => navigate(`/assets/${id}?edit=true`)}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            编辑资产
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-blue-50/50 via-white to-cyan-50/30">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Package size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                {isEdit ? (isViewMode ? '资产详情' : '编辑资产') : '登记新资产'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEdit ? '查看或修改资产信息' : '填写资产基本信息进行登记入库'}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-gradient-to-b from-blue-500 to-cyan-500" />
              基本信息
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <InputField icon={Package} label="资产名称" field="name" placeholder="如：ThinkPad X1 Carbon笔记本" required cols="md:col-span-2 lg:col-span-2" />
              <InputField icon={Tag} label="资产编号" field="code" placeholder="系统自动生成或手动输入" required />
              <InputField icon={Box} label="规格型号" field="specModel" placeholder="如：X1 Carbon Gen 11" />
              <SelectField
                icon={Tag} label="资产类别" field="categoryId" required
                options={categories.map(c => ({ value: c.id, label: c.name }))}
              />
              <SelectField
                icon={Users} label="使用部门" field="departmentId" required
                options={departments.map(d => ({ value: d.id, label: d.name }))}
              />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-gradient-to-b from-emerald-500 to-teal-500" />
              价值与保管信息
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <InputField icon={Calendar} label="购买日期" field="purchaseDate" type="date" required />
              <InputField icon={DollarSign} label="购买价格(元)" field="price" type="number" placeholder="0.00" required />
              <InputField icon={Users} label="保管人" field="custodian" placeholder="输入保管人姓名" required />
              <InputField icon={MapPin} label="存放地点" field="location" placeholder="如：研发区A-101" required cols="md:col-span-2" />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <span className="w-1 h-4 rounded-full bg-gradient-to-b from-violet-500 to-purple-500" />
              备注说明
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                资产描述
              </label>
              <div className="relative">
                <FileText size={15} className="absolute left-3 top-3 text-slate-400" />
                <textarea
                  value={form.description}
                  onChange={e => handleChange('description', e.target.value)}
                  rows={4}
                  placeholder="输入资产详细描述、配置信息等..."
                  disabled={!canEdit}
                  className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 ${!canEdit ? 'bg-slate-50 text-slate-600' : 'bg-white'} outline-none transition-all resize-none disabled:cursor-not-allowed`}
                />
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 text-sm rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium hover:shadow-lg hover:shadow-blue-500/30 transition-all disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? '保存中...' : (isEdit ? '保存修改' : '提交登记')}
              </button>
            </div>
          )}
        </form>
      </div>

      {isViewMode && id && (
        <>
          {currentRequisition && (currentRequisition.status === 'APPROVED' || currentRequisition.status === 'PENDING') && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-blue-50/50 via-white to-cyan-50/30">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <span className="w-1 h-4 rounded-full bg-gradient-to-b from-blue-500 to-cyan-500" />
                  领用信息
                </h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100">
                    <div className="text-xs text-slate-500 mb-1">领用人</div>
                    <div className="text-sm font-semibold text-slate-700">{currentRequisition.applicantName}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-cyan-50/50 border border-cyan-100">
                    <div className="text-xs text-slate-500 mb-1">领用时间</div>
                    <div className="text-sm font-semibold text-slate-700">{formatDateTime(currentRequisition.approveTime || currentRequisition.applyTime)}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-100">
                    <div className="text-xs text-slate-500 mb-1">申请单号</div>
                    <div className="text-sm font-mono text-slate-700">{currentRequisition.id}</div>
                  </div>
                </div>
                {currentRequisition.purpose && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-xs text-slate-500 mb-1">领用用途</div>
                    <div className="text-sm text-slate-700">{currentRequisition.purpose}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-violet-50/50 via-white to-blue-50/30">
              <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-violet-500 to-blue-500" />
                操作时间线
              </h3>
            </div>
            <div className="p-6">
              {assetTimeline.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-400">暂无操作记录</div>
              ) : (
                <div className="space-y-0">
                  {assetTimeline.map((event, idx) => {
                    const typeConfig: Record<string, { icon: any; color: string; bg: string; label: string }> = {
                      REGISTER: { icon: FilePlus, color: 'text-emerald-600', bg: 'bg-emerald-100', label: '登记' },
                      EDIT: { icon: Edit3, color: 'text-blue-600', bg: 'bg-blue-100', label: '编辑' },
                      APPLY: { icon: FilePlus, color: 'text-amber-600', bg: 'bg-amber-100', label: '申请领用' },
                      APPROVE: { icon: UserCheck, color: 'text-blue-600', bg: 'bg-blue-100', label: '审批通过' },
                      REJECT: { icon: AlertTriangleIcon, color: 'text-red-600', bg: 'bg-red-100', label: '申请驳回' },
                      RETURN: { icon: RotateCcw, color: 'text-emerald-600', bg: 'bg-emerald-100', label: '归还' },
                      INVENTORY_DIFF: { icon: AlertTriangleIcon, color: 'text-violet-600', bg: 'bg-violet-100', label: '盘点差异' },
                      STATUS_CHANGE: { icon: History, color: 'text-slate-600', bg: 'bg-slate-100', label: '状态变更' }
                    }
                    const config = typeConfig[event.type] || typeConfig.STATUS_CHANGE
                    const Icon = config.icon
                    const isLast = idx === assetTimeline.length - 1
                    return (
                      <div key={event.id} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`w-8 h-8 rounded-full ${config.bg} flex items-center justify-center shrink-0`}>
                            <Icon size={14} className={config.color} />
                          </div>
                          {!isLast && <div className="w-0.5 flex-1 bg-slate-200 my-1" />}
                        </div>
                        <div className={`pb-6 ${isLast ? 'pb-0' : ''}`}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${config.bg} ${config.color}`}>{config.label}</span>
                            <span className="text-xs text-slate-400">{formatDateTime(event.time)}</span>
                          </div>
                          <div className="text-sm text-slate-700">{event.detail}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">操作人：{event.operatorName}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
