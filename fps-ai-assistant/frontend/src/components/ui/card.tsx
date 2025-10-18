import React from 'react'
import { cn } from '@/lib/utils'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, ...props }, ref) => {
    const baseClasses = 'bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700'
    const combinedClasses = cn(baseClasses, className)

    return <div ref={ref} className={combinedClasses} {...props} />
  }
)

Card.displayName = 'Card'

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, ...props }, ref) => {
    const baseClasses = 'p-6 pb-0'
    const combinedClasses = cn(baseClasses, className)

    return <div ref={ref} className={combinedClasses} {...props} />
  }
)

CardHeader.displayName = 'CardHeader'

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  children: React.ReactNode
}

const CardTitle = React.forwardRef<HTMLParagraphElement, CardTitleProps>(
  ({ className, ...props }, ref) => {
    const baseClasses = 'text-lg font-semibold text-gray-900 dark:text-white'
    const combinedClasses = cn(baseClasses, className)

    return <h3 ref={ref} className={combinedClasses} {...props} />
  }
)

CardTitle.displayName = 'CardTitle'

export interface CardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  children: React.ReactNode
}

const CardDescription = React.forwardRef<HTMLParagraphElement, CardDescriptionProps>(
  ({ className, ...props }, ref) => {
    const baseClasses = 'text-sm text-gray-600 dark:text-gray-400 mt-2'
    const combinedClasses = cn(baseClasses, className)

    return <p ref={ref} className={combinedClasses} {...props} />
  }
)

CardDescription.displayName = 'CardDescription'

export interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

const CardContent = React.forwardRef<HTMLDivElement, CardContentProps>(
  ({ className, ...props }, ref) => {
    const baseClasses = 'p-6 pt-0'
    const combinedClasses = cn(baseClasses, className)

    return <div ref={ref} className={combinedClasses} {...props} />
  }
)

CardContent.displayName = 'CardContent'

export interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

const CardFooter = React.forwardRef<HTMLDivElement, CardFooterProps>(
  ({ className, ...props }, ref) => {
    const baseClasses = 'p-6 pt-0 border-t border-gray-200 dark:border-gray-700'
    const combinedClasses = cn(baseClasses, className)

    return <div ref={ref} className={combinedClasses} {...props} />
  }
)

CardFooter.displayName = 'CardFooter'

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter
}