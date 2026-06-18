import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Save, ClipboardCheck, Users, Calendar,
  AlertTriangle, Building2, Tags, FileText
} from 'lucide-react'
import { useInventoryStore } from '../../store/useInventoryStore'
import { useAssetStore } from '../../store/useAssetStore'
import { useSystemStore } from '../../store/useSystemStore'
import type { InventoryTaskFormData } from '../../types'

export default function InventoryForm() {
  const navigate = useNavigate()
  const { createTask } = useInventoryStore()
  const { departments, categories, users } = useAssetStore()
  const { currentUserId, currentRole } = useSystemStore()

  const canCreate = currentRole === 'ADMIN' || currentRole === 'SYSTEM_ADMIN'

  const [form, setForm] = useState<InventoryTaskFormData>({
    taskName: '',
    scopeType: 'DEPARTMENT',
    scopeValue: '',
    inventoryClerk: '',
    deadline: ''
  })
  const [errors, setErrors] = useState<Partial<Record<keyof InventoryTaskFormData, string>>>({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const qNum = Math.floor((new Date().getMonth() / 3)) + 1
    setForm(prev => ({
      ...prev,
      taskName: `${new Date().getFullYear()}年Q${qNum}资产盘点任务`,
      deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      inventoryClerk: currentUserId
    }))
  }, [currentUserId])

  const handleChange = <K extends keyof InventoryTaskFormData>(
    field: K,
    value: InventoryTaskFormData[K]
  ) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  const validate = () => {
    const e: Partial<Record<keyof InventoryTaskFormData, string>> = {}
    if (!form.taskName.trim()) e.taskName = '请输入任务名称'
    if (!form.scopeValue) e.scopeValue = form.scopeType === 'DEPARTMENT' ? '请选择盘点部门' : '请选择资产类别'
    if (!form.inventoryClerk) e.inventoryClerk = '请指定盘点人'
    if (!form.deadline) e.deadline = '请选择截止日期'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate() || !canCreate) return
    setSubmitting(true)
    await new Promise(r => setTimeout(r, 300))
    createTask(form, currentUserId)
    setSubmitting(false)
    navigate('/inventory')
  }

  const scopeOptions = form.scopeType === 'DEPARTMENT'
    ? [{ value: 'all', label: '全部部门' }, ...departments.map(d => ({ value: d.id, label: d.name }))]
    : categories.map(c => ({ value: c.id, label: c.name }))

  if (!canCreate) {
    return (
      <div className="max-w-xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-5"
        >
          <ArrowLeft size={16} /> 返回
        </button>
        <div className="bg-white rounded-2xl p-10 shadow-sm border border-slate-100/80 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center">
            <AlertTriangle size={32} className="text-amber-500" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-800 mb-1">权限不足</h2>
            <p className="text-sm text-slate-500">您没有创建盘点任务的权限，请联系资产管理员</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ArrowLeft size={16} /> 返回
      </button>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-slate-100/80 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-violet-50/50 via-white to-blue-50/30">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-violet-500/20">
              <ClipboardCheck size={20} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">创建盘点任务</h2>
              <p className="text-xs text-slate-500 mt-0.5">设置盘点范围和人员，生成盘点单</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              任务名称 <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <FileText size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={form.taskName}
                onChange={e => handleChange('taskName', e.target.value)}
                placeholder="如：2024年Q1技术研发部资产盘点"
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border ${
                  errors.taskName
                    ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100'
                    : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100'
                } outline-none transition-all`}
              />
            </div>
            {errors.taskName && <p className="mt-1 text-xs text-red-500">{errors.taskName}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-2">
              盘点范围类型 <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => { handleChange('scopeType', 'DEPARTMENT'); handleChange('scopeValue', '') }}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${
                  form.scopeType === 'DEPARTMENT'
                    ? 'border-blue-500 bg-blue-50/50'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  form.scopeType === 'DEPARTMENT' ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  <Building2 size={18} />
                </div>
                <div>
                  <div className={`text-sm font-medium ${
                    form.scopeType === 'DEPARTMENT' ? 'text-blue-700' : 'text-slate-700'
                  }`}>按部门盘点</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">选择一个或全部部门</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => { handleChange('scopeType', 'CATEGORY'); handleChange('scopeValue', '') }}
                className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${
                  form.scopeType === 'CATEGORY'
                    ? 'border-violet-500 bg-violet-50/50'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  form.scopeType === 'CATEGORY' ? 'bg-violet-500 text-white' : 'bg-slate-100 text-slate-500'
                }`}>
                  <Tags size={18} />
                </div>
                <div>
                  <div className={`text-sm font-medium ${
                    form.scopeType === 'CATEGORY' ? 'text-violet-700' : 'text-slate-700'
                  }`}>按资产类别盘点</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">选择资产类别进行盘点</div>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              选择{form.scopeType === 'DEPARTMENT' ? '盘点部门' : '资产类别'} <span className="text-red-500">*</span>
            </label>
            <select
              value={form.scopeValue}
              onChange={e => handleChange('scopeValue', e.target.value)}
              className={`w-full px-3 py-2.5 text-sm rounded-xl border ${
                errors.scopeValue
                  ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100'
                  : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100'
              } outline-none bg-white transition-all`}
            >
              <option value="">请选择...</option>
              {scopeOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {errors.scopeValue && <p className="mt-1 text-xs text-red-500">{errors.scopeValue}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                指定盘点人 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Users size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
                <select
                  value={form.inventoryClerk}
                  onChange={e => handleChange('inventoryClerk', e.target.value)}
                  className={`w-full pl-9 pr-8 py-2.5 text-sm rounded-xl border appearance-none ${
                    errors.inventoryClerk
                      ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100'
                  } bg-white outline-none transition-all`}
                >
                  <option value="">请选择盘点人</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role === 'ADMIN' ? '管理员' : u.role === 'MANAGER' ? '主管' : '员工'})</option>
                  ))}
                </select>
              </div>
              {errors.inventoryClerk && <p className="mt-1 text-xs text-red-500">{errors.inventoryClerk}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">
                截止日期 <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Calendar size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  value={form.deadline}
                  onChange={e => handleChange('deadline', e.target.value)}
                  className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border ${
                    errors.deadline
                      ? 'border-red-300 focus:border-red-400 focus:ring-2 focus:ring-red-100'
                      : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100'
                  } bg-white outline-none transition-all`}
                />
              </div>
              {errors.deadline && <p className="mt-1 text-xs text-red-500">{errors.deadline}</p>}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-500">
            <p className="mb-1.5 font-medium text-slate-600">说明：</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>创建后任务状态为「草稿」，可点击「开始盘点」进入实盘录入阶段</li>
              <li>盘点范围选定后不可修改，请确认后再提交</li>
              <li>系统将根据选定范围自动生成盘点单</li>
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-600 hover:bg-white transition-colors"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-2.5 text-sm rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white font-medium hover:shadow-lg hover:shadow-violet-500/30 transition-all disabled:opacity-60"
          >
            <Save size={16} />
            {submitting ? '创建中...' : '创建盘点任务'}
          </button>
        </div>
      </form>
    </div>
  )
}
