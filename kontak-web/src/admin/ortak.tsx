import { PLAN_ADI } from '../lib/plan'

const PLAN_RENK: Record<string, string> = {
  free: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300',
  starter: 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300',
  basic: 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300',
  pro: 'bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300',
  full: 'bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300',
}

export function PlanRozeti({ plan, deneme = false }: { plan: string; deneme?: boolean }) {
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${PLAN_RENK[plan] ?? PLAN_RENK.free}`}>
      {PLAN_ADI[plan] ?? plan}{deneme ? ' (Deneme)' : ''}
    </span>
  )
}

export function Kart({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm ${className}`}>
      {children}
    </div>
  )
}
