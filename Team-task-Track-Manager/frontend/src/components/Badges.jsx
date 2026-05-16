const STATUS_COLORS = {
  Pending: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-300 border border-yellow-500/30',
  Ongoing: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30',
  Submitted: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30',
  Completed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
  Rejected: 'bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30',
  Skipped: 'bg-gray-500/15 text-gray-700 dark:text-gray-300 border border-gray-500/30',
}

const PRIORITY_COLORS = {
  Low: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
  Medium: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30',
  High: 'bg-red-500/15 text-red-700 dark:text-red-300 border border-red-500/30',
}

export function StatusBadge({ status }) {
  return <span className={`chip ${STATUS_COLORS[status] || STATUS_COLORS.Pending}`}>{status}</span>
}

export function PriorityBadge({ priority }) {
  return <span className={`chip ${PRIORITY_COLORS[priority] || PRIORITY_COLORS.Medium}`}>{priority}</span>
}

export const TASK_STATUSES = ['Pending', 'Ongoing', 'Submitted', 'Completed', 'Rejected', 'Skipped']
export const PRIORITIES = ['Low', 'Medium', 'High']
