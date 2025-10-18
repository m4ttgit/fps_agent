'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Dashboard } from '@/components/fps/dashboard'
import { CreateProjectDialog } from '@/components/fps/create-project-dialog'
import { useProjectStore } from '@/lib/stores/project-store'
import type { Project } from '@/lib/stores/project-store'

export default function DashboardPage() {
  const router = useRouter()
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  const {
    projects,
    getActiveProjects,
    getCompletedProjects,
    getAverageCompletion,
    deleteProject
  } = useProjectStore()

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

  // Calculate stats from real data
  const activeProjects = getActiveProjects().length
  const completedProjects = getCompletedProjects().length
  const averageCompletion = getAverageCompletion()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
      </div>
    </div>
  )
}