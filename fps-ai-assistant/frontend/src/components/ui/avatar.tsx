// Simplified avatar component for FPS AI Assistant
// This will be enhanced with React once dependencies are installed

export interface AvatarProps {
  src?: string
  alt?: string
  fallback?: string
  className?: string
}

export function createAvatar(props: AvatarProps): string {
  const { src, alt = '', fallback = '', className = '' } = props

  const baseClasses = 'relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full'
  const combinedClasses = [baseClasses, className].filter(Boolean).join(' ')

  if (src) {
    return `<img src="${src}" alt="${alt}" class="${combinedClasses}" />`
  }

  const fallbackClasses = 'flex h-full w-full items-center justify-center rounded-full bg-gray-100 text-gray-600 font-medium'
  return `
    <div class="${combinedClasses}">
      <div class="${fallbackClasses}">
        ${fallback || alt?.charAt(0)?.toUpperCase() || 'U'}
      </div>
    </div>
  `
}

export function Avatar(props: AvatarProps): string {
  return createAvatar(props)
}

export interface AvatarFallbackProps {
  children: string
  className?: string
}

export function createAvatarFallback(props: AvatarFallbackProps): string {
  const { children, className = '' } = props

  const baseClasses = 'flex h-full w-full items-center justify-center rounded-full bg-gray-100 text-gray-600 font-medium'
  const combinedClasses = [baseClasses, className].filter(Boolean).join(' ')

  return `<div class="${combinedClasses}">${children}</div>`
}

export function AvatarFallback(props: AvatarFallbackProps): string {
  return createAvatarFallback(props)
}