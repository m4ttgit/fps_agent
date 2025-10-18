// Simplified tooltip component for FPS AI Assistant
// This will be enhanced with React once dependencies are installed

export interface TooltipProps {
  children: string
  content: string
  className?: string
}

export function createTooltip(props: TooltipProps): string {
  const { children, content, className = '' } = props

  const baseClasses = 'relative inline-block'
  const tooltipClasses = 'absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded whitespace-nowrap opacity-0 pointer-events-none transition-opacity duration-200 hover:opacity-100 z-50'

  const combinedClasses = [baseClasses, className].filter(Boolean).join(' ')

  return `
    <div class="${combinedClasses}">
      ${children}
      <div class="${tooltipClasses}">
        ${content}
      </div>
    </div>
  `
}

export function Tooltip(props: TooltipProps): string {
  return createTooltip(props)
}