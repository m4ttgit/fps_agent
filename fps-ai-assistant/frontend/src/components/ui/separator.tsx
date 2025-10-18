// Simplified separator component for FPS AI Assistant
// This will be enhanced with React once dependencies are installed

export interface SeparatorProps {
  orientation?: 'horizontal' | 'vertical'
  className?: string
}

export function createSeparator(props: SeparatorProps): string {
  const { orientation = 'horizontal', className = '' } = props

  const baseClasses = 'shrink-0 bg-gray-200'

  const orientationClasses = {
    horizontal: 'h-px w-full',
    vertical: 'h-full w-px',
  }

  const combinedClasses = [
    baseClasses,
    orientationClasses[orientation],
    className
  ].filter(Boolean).join(' ')

  return `<div class="${combinedClasses}" />`
}

export function Separator(props: SeparatorProps): string {
  return createSeparator(props)
}