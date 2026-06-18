import { Bell, Search, User, ChevronDown } from 'lucide-react'
import { useState, useRef, useEffect, useMemo } from 'react'
import { useSystemStore } from '../../store/useSystemStore'
import { useAssetStore } from '../../store/useAssetStore'
import { useRequisitionStore } from '../../store/useRequisitionStore'
import { getRoleText } from '../../utils/format'

export default function Header() {
  const [showUserMenu, setShowUserMenu] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const currentUserId = useSystemStore(s => s.currentUserId)
  const currentRole = useSystemStore(s => s.currentRole)
  const setCurrentUser = useSystemStore(s => s.setCurrentUser)
  const users = useAssetStore(s => s.users)
  const requisitions = useRequisitionStore(s => s.requisitions)

  const currentUser = useMemo(() => users.find(u => u.id === currentUserId), [users, currentUserId])

  const pendingCount = useMemo(() => {
    if (currentRole === 'MANAGER') {
      const deptUserIds = users.filter(u => u.departmentId === currentUser?.departmentId).map(u => u.id)
      return requisitions.filter(r => r.status === 'PENDING' && deptUserIds.includes(r.applicantId)).length
    }
    return requisitions.filter(r => r.status === 'PENDING').length
  }, [requisitions, currentRole, currentUser, users])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleUserChange = (userId: string) => {
    setCurrentUser(userId)
    setShowUserMenu(false)
  }

  const pathNames: Record<string, string> = {
    '/': '仪表板',
    '/assets': '资产管理',
    '/assets/new': '新增资产',
    '/requisitions': '领用归还',
    '/requisitions/approve': '审批管理',
    '/inventory': '盘点管理',
    '/inventory/new': '创建盘点',
    '/statistics': '统计报表',
    '/export': '导出中心'
  }

  const currentPath =
    typeof window !== 'undefined'
      ? Object.keys(pathNames).find(p =>
          p === '/'
            ? window.location.pathname === '/'
            : window.location.pathname.startsWith(p)
        ) || '/'
      : '/'

  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/70 sticky top-0 z-30">
      <div className="h-full px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold text-slate-800 tracking-tight">
            {pathNames[currentPath]}
          </h1>
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-100/60 rounded-lg text-xs text-slate-500">
            <Search size={14} />
            <span>固定资产管理系统 v1.0</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors">
            <Bell size={18} />
            {pendingCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            )}
          </button>

          <div className="h-8 w-px bg-slate-200" />

          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white text-sm font-medium shadow-md shadow-blue-500/20">
                {currentUser?.name?.charAt(0) || <User size={16} />}
              </div>
              <div className="hidden sm:flex flex-col items-start text-left">
                <span className="text-sm font-medium text-slate-700 leading-tight">
                  {currentUser?.name}
                </span>
                <span className="text-[11px] text-slate-500 leading-tight">
                  {getRoleText(currentUser?.role || '')}
                </span>
              </div>
              <ChevronDown
                size={14}
                className={`text-slate-400 transition-transform duration-200 ${showUserMenu ? 'rotate-180' : ''}`}
              />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-3 bg-gradient-to-r from-slate-50 to-blue-50/30 border-b border-slate-100">
                  <div className="text-xs text-slate-500 mb-1">切换角色（演示）</div>
                </div>
                <div className="py-1 max-h-64 overflow-y-auto">
                  {users.map(user => (
                    <button
                      key={user.id}
                      onClick={() => handleUserChange(user.id)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                        user.id === currentUserId
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-300 to-slate-400 flex items-center justify-center text-white text-xs font-medium shrink-0">
                        {user.name.charAt(0)}
                      </div>
                      <div className="flex-1 text-left">
                        <div className="font-medium">{user.name}</div>
                        <div className="text-xs text-slate-400">{getRoleText(user.role)}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
