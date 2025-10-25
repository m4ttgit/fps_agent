'use client'

import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { AIConfigDashboard } from '@/components/ai-config-dashboard'

export default function AIConfigPage() {
  return (
    <DashboardLayout>
      <AIConfigDashboard />
    </DashboardLayout>
  )
}