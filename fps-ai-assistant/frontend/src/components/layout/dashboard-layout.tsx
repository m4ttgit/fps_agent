'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  LayoutDashboard,
  Settings,
  Bot,
  FileText,
  Search,
  Lightbulb,
  Menu,
  X,
  ChevronRight
} from 'lucide-react'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const pathname = usePathname()

  const navigation = [
    {
      name: 'Main Dashboard',
      href: '/dashboard',
      icon: LayoutDashboard,
      current: pathname === '/dashboard',
      description: 'Project overview and management'
    },
    {
      name: 'AI Configuration',
      href: '/dashboard/ai-config',
      icon: Bot,
      current: pathname === '/dashboard/ai-config',
      description: 'AI models and API keys'
    },
  ]

  const fpsStages = [
    {
      name: 'Facts Collection',
      href: '#',
      icon: FileText,
      description: 'Gather and analyze information'
    },
    {
      name: 'Problem Analysis',
      href: '#',
      icon: Search,
      description: 'Identify root causes'
    },
    {
      name: 'Solution Generation',
      href: '#',
      icon: Lightbulb,
      description: 'Create actionable solutions'
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-black/75" onClick={() => setSidebarOpen(false)} />
          <div className="relative flex w-full max-w-xs flex-1 flex-col bg-white">
            <div className="absolute right-0 top-0 -mr-12 pt-2">
              <button
                type="button"
                className="ml-1 flex h-10 w-10 items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-6 w-6 text-white" />
              </button>
            </div>
            <SidebarContent navigation={navigation} fpsStages={fpsStages} />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-card px-6 py-4 shadow-sm border-r border-border">
          <SidebarContent navigation={navigation} fpsStages={fpsStages} />
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-72">
        {/* Top navigation */}
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-border bg-card px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
          <button
            type="button"
            className="-m-2.5 p-2.5 text-muted-foreground lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Separator */}
          <div className="h-6 w-px bg-border lg:hidden" aria-hidden="true" />

          <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
            <div className="flex flex-1 items-center">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-foreground">
                    FPS AI Assistant
                  </h1>
                  <p className="text-xs text-muted-foreground">
                    AI-powered critical thinking platform
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-x-4 lg:gap-x-6">
              {/* Quick actions */}
              <Button variant="outline" size="sm">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Button>

              <Link href="/">
                <Button variant="ghost" size="sm">
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Page content */}
        <main className="py-8">
          <div className="px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

function SidebarContent({ navigation, fpsStages }: { navigation: any[], fpsStages: any[] }) {
  return (
    <>
      {/* Logo */}
      <div className="flex h-16 shrink-0 items-center">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">FPS Assistant</h2>
            <p className="text-xs text-muted-foreground">AI-Powered Analysis</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col">
        <ul role="list" className="flex flex-1 flex-col gap-y-7">
          <li>
            <ul role="list" className="-mx-2 space-y-1">
              {navigation.map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className={`group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold transition-colors ${
                      item.current
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:text-foreground hover:bg-accent'
                    }`}
                  >
                    <item.icon className={`h-6 w-6 shrink-0 ${
                      item.current ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                    }`} />
                    <div className="flex-1">
                      <div>{item.name}</div>
                      <div className={`text-xs ${
                        item.current ? 'text-primary/80' : 'text-muted-foreground'
                      }`}>
                        {item.description}
                      </div>
                    </div>
                    {item.current && (
                      <ChevronRight className="h-4 w-4 text-blue-600" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </li>

          <li>
            <div className="text-xs font-semibold leading-6 text-muted-foreground uppercase tracking-wider">
              FPS Process
            </div>
            <ul role="list" className="-mx-2 mt-2 space-y-1">
              {fpsStages.map((stage) => (
                <li key={stage.name}>
                  <Link
                    href={stage.href}
                    className="group flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold text-muted-foreground hover:text-foreground hover:bg-accent"
                  >
                    <stage.icon className="h-6 w-6 shrink-0 text-muted-foreground group-hover:text-foreground" />
                    <div className="flex-1">
                      <div>{stage.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {stage.description}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </li>

          {/* Status indicators */}
          <li className="mt-auto">
            <div className="rounded-lg bg-muted p-4">
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                <span className="text-sm font-medium text-foreground">System Status</span>
              </div>
              <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center justify-between">
                  <span>AI Services</span>
                  <Badge variant="outline" className="text-xs">Ready</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Database</span>
                  <Badge variant="outline" className="text-xs">Connected</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>File Processing</span>
                  <Badge variant="outline" className="text-xs">Active</Badge>
                </div>
              </div>
            </div>
          </li>
        </ul>
      </nav>
    </>
  )
}