'use client'

import * as React from 'react'

interface ToastProps {
  children: React.ReactNode
}

export function Toast({ children }: ToastProps) {
  return (
    <div className="toast">
      {children}
    </div>
  )
}

export function ToastTitle({ children }: ToastProps) {
  return (
    <div className="toast-title">
      {children}
    </div>
  )
}

export function ToastDescription({ children }: ToastProps) {
  return (
    <div className="toast-description">
      {children}
    </div>
  )
}

export function ToastClose() {
  return (
    <button className="toast-close">
      ×
    </button>
  )
}

export function ToastViewport() {
  return (
    <div className="toast-viewport" />
  )
}

export function ToastProvider({ children }: ToastProps) {
  return (
    <div className="toast-provider">
      {children}
    </div>
  )
}