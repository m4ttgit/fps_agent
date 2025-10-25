'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { DashboardLayout } from '@/components/layout/dashboard-layout'
import { Dashboard } from '@/components/fps/dashboard'
import { CreateProjectDialog } from '@/components/fps/create-project-dialog'
import { useProjectStore } from '@/lib/stores/project-store'
import type { Project } from '@/lib/stores/project-store'

export default function DashboardPage() {
  const router = useRouter()
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [isHydrated, setIsHydrated] = useState(false)

  const {
    projects,
    getActiveProjects,
    getCompletedProjects,
    getAverageCompletion,
    deleteProject
  } = useProjectStore()

  // Handle hydration to prevent server/client mismatch
  useEffect(() => {
    setIsHydrated(true)
  }, [])

  const handleProjectSelect = (project: Project) => {
    console.log('Selected project:', project)
    // TODO: Navigate to project detail page
  }

  const handleProjectCreate = () => {
    setShowCreateDialog(true)
  }

  const handleProjectContinue = (project: Project) => {
    router.push(`/dashboard/project/${project.id}`)
  }

  const handleProjectDelete = (project: Project) => {
    if (confirm(`Are you sure you want to delete "${project.title}"? This action cannot be undone.`)) {
      deleteProject(project.id)
    }
  }

  // Calculate stats from real data (only after hydration)
  const activeProjects = isHydrated ? getActiveProjects().length : 0
  const completedProjects = isHydrated ? getCompletedProjects().length : 0
  const averageCompletion = isHydrated ? getAverageCompletion() : 0

  // Show loading state during hydration
  if (!isHydrated) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <Dashboard
        projects={projects}
        activeProjects={activeProjects}
        completedProjects={completedProjects}
        averageCompletion={averageCompletion}
        onProjectSelect={handleProjectSelect}
        onProjectCreate={handleProjectCreate}
        onProjectContinue={handleProjectContinue}
        onProjectDelete={handleProjectDelete}
      />

      <CreateProjectDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
      />
    </DashboardLayout>
  )
}