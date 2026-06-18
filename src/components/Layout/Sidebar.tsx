import { useMemo } from 'react'
import { LayoutDashboard, Package, ClipboardList, ClipboardCheck, BarChart3, FileSpreadsheet, ChevronLeft, ChevronRight, PackageCheck } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { useSystemStore } from '../../store/useSystemStore'
import { useRequisitionStore } from '../../store/useRequisitionStore'
import { useInventoryStore } from '../../store/useInventoryStore'
import { useAssetStore } from '../../store/useAssetStore'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: unknown[]) {
  return twMerge(clsx(inputs))
}

const menuItems = [
  { path: '/', label: '仪表板', icon: LayoutDashboard },
  { path: '/assets', label: '资产管理', icon: Package },
  { path: '/requisitions', label: '领用归还', icon: ClipboardList },
  { path: '/requisitions/approve', label: '审批管理', icon: PackageCheck, badge: true },
  { path: '/inventory', label: '盘点管理', icon: ClipboardCheck, badge: true },
  { path: '/statistics', label: '统计报表', icon: BarChart3 },
  { path: '/export', label: '导出中心', icon: FileSpreadsheet }
]

export default function Sidebar() {
  const sidebarCollapsed = useSystemStore(s => s.sidebarCollapsed)
  const toggleSidebar = useSystemStore(s => s.toggleSidebar)
  const currentRole = useSystemStore(s => s.currentRole)
  const currentUserId = useSystemStore(s => s.currentUserId)

  const location = useLocation()

  const requisitions = useRequisitionStore(s => s.requisitions)
  const tasks = useInventoryStore(s => s.tasks)
  const users = useAssetStore(s => s.users)

  const currentUser = useMemo(() => users.find(u => u.id === currentUserId), [users, currentUserId])

  const pendingCount = useMemo(() => {
    if (currentRole === 'MANAGER') {
      const deptUserIds = users.filter(u => u.departmentId === currentUser?.departmentId).map(u => u.id)
      return requisitions.filter(r => r.status === 'PENDING' && deptUserIds.includes(r.applicantId)).length
    }
    return requisitions.filter(r => r.status === 'PENDING').length
  }, [requisitions, currentRole, currentUser, users])

  const inventoryCount = useMemo(() => {
    return tasks.filter(t => t.status === 'DRAFT' || t.status === 'IN_PROGRESS').length
  }, [tasks])

  const getBadge = (item: typeof menuItems[number]) => {
    if (!item.badge) return null
    if (item.path === '/requisitions/approve' && pendingCount > 0) {
      return (
        <span className="ml-auto inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-xs font-medium text-white bg-red-500 rounded-full">
          {pendingCount}
        </span>
      )
    }
    if (item.path === '/inventory' && inventoryCount > 0) {
      return (
        <span className="ml-auto inline-flex items-center justify-center min-w-5 h-5 px-1.5 text-xs font-medium text-white bg-amber-500 rounded-full">
          {inventoryCount}
        </span>
      )
    }
    return null
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white transition-all duration-300 z-40 flex flex-col',
        sidebarCollapsed ? 'w-16' : 'w-60'
      )}
    >
      <div className="h-16 flex items-center justify-center border-b border-slate-700/50 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Package size={20} />
          </div>
          {!sidebarCollapsed && (
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-wide">固定资产管理</span>
              <span className="text-[10px] text-slate-400">Fixed Asset System</span>
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        <ul className="space-y-1 px-2">
          {menuItems.map(item => {
            const Icon = item.icon
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path)

            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group',
                    isActive
                      ? 'bg-gradient-to-r from-blue-600/90 to-blue-700/80 text-white shadow-md shadow-blue-900/30'
                      : 'text-slate-300 hover:bg-slate-700/40 hover:text-white'
                  )}
                >
                  <Icon
                    size={18}
                    className={cn(
                      'shrink-0 transition-transform duration-200',
                      isActive ? '' : 'group-hover:scale-110'
                    )}
                  />
                  {!sidebarCollapsed && (
                    <>
                      <span className="text-sm font-medium flex-1 whitespace-nowrap">
                        {item.label}
                      </span>
                      {getBadge(item)}
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      <button
        onClick={toggleSidebar}
        className="h-12 border-t border-slate-700/50 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-700/30 transition-colors shrink-0"
      >
        {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>
    </aside>
  )
}
