import React from 'react'
import { cn } from '@/lib/utils'

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number
  max?: number
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value = 0, max = 100, ...props }, ref) => {
    const percentage = Math.min((value / max) * 100, 100)

    const baseClasses = 'w-full bg-gray-200 rounded-full h-2.5'
    const progressClasses = 'bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-in-out'
    const combinedClasses = cn(baseClasses, className)

    return (
      <div ref={ref} className={combinedClasses} {...props}>
        <div
          className={progressClasses}
          style={{ width: `${percentage}%` }}
        />
      </div>
    )
  }
)

Progress.displayName = 'Progress'

export { Progress }