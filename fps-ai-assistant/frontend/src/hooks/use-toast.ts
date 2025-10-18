// Simplified toast hook for FPS AI Assistant
// This will be enhanced with React once dependencies are installed

export interface Toast {
  id: string
  title?: string
  description?: string | undefined
  action?: string
  variant?: 'default' | 'destructive'
}

export interface ToastState {
  toasts: Toast[]
}

export interface ToastActions {
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
  clearToasts: () => void
}

// Simple in-memory toast state management
class ToastManager {
  private toasts: Toast[] = []
  private listeners: Set<(toasts: Toast[]) => void> = new Set()

  addToast(toast: Omit<Toast, 'id'>) {
    const id = Math.random().toString(36).substr(2, 9)
    const newToast: Toast = { id, ...toast }

    this.toasts.push(newToast)
    this.notifyListeners()

    // Auto-remove after 5 seconds
    setTimeout(() => {
      this.removeToast(id)
    }, 5000)
  }

  removeToast(id: string) {
    this.toasts = this.toasts.filter(toast => toast.id !== id)
    this.notifyListeners()
  }

  clearToasts() {
    this.toasts = []
    this.notifyListeners()
  }

  getToasts(): Toast[] {
    return [...this.toasts]
  }

  subscribe(listener: (toasts: Toast[]) => void) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.getToasts()))
  }
}

// Global toast manager instance
const toastManager = new ToastManager()

// Hook function (will be enhanced with React useState)
export function useToast(): { toasts: Toast[] } & ToastActions {
  // For now, return a simple object with the current toasts
  // This will be enhanced with React state management
  return {
    toasts: toastManager.getToasts(),
    addToast: (toast: Omit<Toast, 'id'>) => toastManager.addToast(toast),
    removeToast: (id: string) => toastManager.removeToast(id),
    clearToasts: () => toastManager.clearToasts(),
  }
}

// Utility functions for common toast types
export const toast = {
  success: (title: string, description?: string) => {
    toastManager.addToast({ title, description, variant: 'default' })
  },

  error: (title: string, description?: string) => {
    toastManager.addToast({ title, description, variant: 'destructive' })
  },

  info: (title: string, description?: string) => {
    toastManager.addToast({ title, description, variant: 'default' })
  },

  warning: (title: string, description?: string) => {
    toastManager.addToast({ title, description, variant: 'default' })
  },
}