// Simplified toaster component for FPS AI Assistant
// This will be enhanced with React once dependencies are installed

export interface ToasterProps {
  className?: string
}

export function createToaster(props: ToasterProps = {}): string {
  const { className = '' } = props

  const baseClasses = 'fixed top-0 right-0 z-50 p-4 space-y-2'
  const combinedClasses = [baseClasses, className].filter(Boolean).join(' ')

  // For now, return a simple container
  // This will be enhanced with React state management
  return `<div class="${combinedClasses}" id="toaster-container"></div>`
}

export function Toaster(props?: ToasterProps): string {
  return createToaster(props)
}