import { type ReactNode } from 'react'
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

function cn(...inputs: unknown[]) {
  return twMerge(clsx(inputs))
}

interface StatCardProps {
  title: string
  value: ReactNode
  icon: ReactNode
  description?: string
  trend?: 'up' | 'down'
  trendValue?: string
  gradient?: string
  className?: string
}

export default function StatCard({
  title,
  value,
  icon,
  description,
  trend,
  trendValue,
  gradient = 'from-blue-500 to-cyan-500',
  className
}: StatCardProps) {
  return (
    <div
      className={cn(
        'relative bg-white rounded-2xl p-5 shadow-sm border border-slate-100/80 hover:shadow-md hover:border-slate-200/80 transition-all duration-300 overflow-hidden group',
        className
      )}
    >
      <div
        className={cn(
          'absolute -right-10 -top-10 w-32 h-32 rounded-full opacity-10 bg-gradient-to-br transition-transform duration-500 group-hover:scale-110',
          gradient
        )}
      />

      <div className="relative flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-500 truncate">{title}</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-800 tracking-tight">
              {value}
            </span>
            {trend && trendValue && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded',
                  trend === 'up'
                    ? 'text-emerald-600 bg-emerald-50'
                    : 'text-red-600 bg-red-50'
                )}
              >
                {trend === 'up' ? (
                  <ArrowUpRight size={12} />
                ) : (
                  <ArrowDownRight size={12} />
                )}
                {trendValue}
              </span>
            )}
          </div>
          {description && (
            <p className="mt-1 text-xs text-slate-400">{description}</p>
          )}
        </div>
        <div
          className={cn(
            'w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center text-white shadow-md shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3',
            gradient
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  )
}
