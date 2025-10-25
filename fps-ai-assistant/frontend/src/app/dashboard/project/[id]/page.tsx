'use client'

import { useParams, useRouter } from 'next/navigation'
import { useProjectStore } from '@/lib/stores/project-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ArrowLeft, Edit, Trash2, Plus, FileText, Search, Lightbulb } from 'lucide-react'
import { useState, useEffect } from 'react'
import { FactsStage, ProblemsStage } from '@/components/fps/__init__'
import { SolutionsStage } from '@/components/fps/solutions-stage'
import type { Fact, Constraint } from '@/components/fps/facts-stage'
import type { Problem } from '@/components/fps/problems-stage'
import type { Problem as ProjectProblem } from '@/lib/stores/project-store'

export default function ProjectWorkspacePage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  const { getProjectById, updateProject, deleteProject } = useProjectStore()
  const project = getProjectById(projectId)

  // Initialize with consistent default state for SSR
  const [activeStage, setActiveStage] = useState<'facts' | 'problems' | 'solutions'>('facts')
  const [problems, setProblems] = useState<ProjectProblem[]>([])
  const [isClient, setIsClient] = useState(false)

  // Load problems from localStorage only on client side
  useEffect(() => {
    setIsClient(true)

    // Set initial active stage from project or localStorage
    if (project?.currentStage) {
      setActiveStage(project.currentStage)
    }

    // Load problems from localStorage or project data
    const loadProblemsFromStorage = (): ProjectProblem[] => {
      try {
        // First try to load from localStorage (draft data)
        const savedDraft = localStorage.getItem(`fps_problems_draft_${projectId}`)
        if (savedDraft) {
          const draftData = JSON.parse(savedDraft)
          if (draftData.problems && draftData.problems.length > 0) {
            return draftData.problems
          }
        }

        // Fallback to project data if available
        if (project?.problems && project.problems.length > 0) {
          return project.problems
        }

        return []
      } catch (error) {
        console.error('Error loading problems:', error)
        return project?.problems || []
      }
    }

    setProblems(loadProblemsFromStorage())
  }, [projectId, project?.currentStage, project?.problems])

  // Don't render until client-side hydration is complete
  if (!isClient) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading project...</p>
        </div>
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Project Not Found</CardTitle>
            <CardDescription>The project you're looking for doesn't exist.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push('/dashboard')} className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleStageChange = (stage: 'facts' | 'problems' | 'solutions') => {
    setActiveStage(stage)
    updateProject(project.id, { currentStage: stage })
  }

  const handleDeleteProject = () => {
    if (confirm('Are you sure you want to delete this project? This action cannot be undone.')) {
      deleteProject(project.id)
      router.push('/dashboard')
    }
  }

  const getStageProgress = (stage: string) => {
    switch (stage) {
      case 'facts': return project.progress?.facts || 0
      case 'problems': return project.progress?.problems || 0
      case 'solutions': return project.progress?.solutions || 0
      default: return 0
    }
  }

  const overallProgress = Math.round(
    ((project.progress?.facts || 0) + (project.progress?.problems || 0) + (project.progress?.solutions || 0)) / 3
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{project.title}</h1>
                <p className="text-gray-600 mt-1">{project.description}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm">
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
              <Button variant="outline" size="sm" onClick={handleDeleteProject}>
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            </div>
          </div>
        </div>

        {/* Project Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mb-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>FPS Workspace</CardTitle>
                  <Badge variant={project.status === 'completed' ? 'default' : 'secondary'}>
                    {project.status.replace('_', ' ')}
                  </Badge>
                </div>
                <CardDescription>
                  Overall Progress: {overallProgress}%
                </CardDescription>
                <Progress value={overallProgress} className="mt-2" />
              </CardHeader>

              <CardContent>
                {/* Stage Navigation */}
                <div className="flex items-center space-x-1 mb-8 bg-gray-100 rounded-lg p-1">
                  {(['facts', 'problems', 'solutions'] as const).map((stage) => (
                    <button
                      key={stage}
                      onClick={() => handleStageChange(stage)}
                      className={`flex-1 flex items-center justify-center space-x-2 py-3 px-4 rounded-md text-sm font-medium transition-colors ${
                        activeStage === stage
                          ? 'bg-white text-blue-600 shadow-sm'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {stage === 'facts' && <FileText className="w-4 h-4" />}
                      {stage === 'problems' && <Search className="w-4 h-4" />}
                      {stage === 'solutions' && <Lightbulb className="w-4 h-4" />}
                      <span className="capitalize">{stage}</span>
                      <span className="text-xs">({getStageProgress(stage)}%)</span>
                    </button>
                  ))}
                </div>

                {/* Stage Content */}
                <div className="min-h-[400px]">
                  {activeStage === 'facts' && (
                    <FactsStage
                      projectId={project.id}
                      onComplete={(facts: Fact[], constraints: Constraint[]) => {
                        console.log('Facts stage completed:', { facts, constraints })
                        // Update project progress
                        updateProject(project.id, {
                          progress: {
                            ...project.progress,
                            facts: Math.min(100, facts.length * 10) // Simple progress calculation
                          }
                        })
                        // Auto-advance to problems stage
                        handleStageChange('problems')
                      }}
                    />
                  )}

                  {activeStage === 'problems' && (
                    <ProblemsStage
                      projectId={project.id}
                      facts={[]} // You can pass actual facts from the project data if available
                      onComplete={(problems: Problem[]) => {
                        console.log('Problems stage completed:', { problems })
                        // Update project progress and save problems data
                        updateProject(project.id, {
                          progress: {
                            ...project.progress,
                            problems: Math.min(100, problems.length * 20) // Simple progress calculation
                          },
                          problems: problems // Save problems data to project
                        })
                        // Auto-advance to solutions stage
                        handleStageChange('solutions')
                      }}
                    />
                  )}

                  {activeStage === 'solutions' && (
                    <SolutionsStage
                      projectId={project.id}
                      problems={problems} // Pass actual problems from localStorage or project data
                      onComplete={(solutions) => {
                        console.log('Solutions stage completed:', { solutions })
                        // Update project progress
                        updateProject(project.id, {
                          progress: {
                            ...project.progress,
                            solutions: Math.min(100, solutions.length * 25) // Simple progress calculation
                          }
                        })
                        // Mark project as completed if all stages are done
                        if (solutions.length > 0) {
                          updateProject(project.id, { status: 'completed' })
                        }
                      }}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Project Info */}
            <Card>
              <CardHeader>
                <CardTitle>Project Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">Status</p>
                  <Badge variant={project.status === 'completed' ? 'default' : 'secondary'}>
                    {project.status.replace('_', ' ')}
                  </Badge>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700">Current Stage</p>
                  <p className="text-sm text-gray-900 capitalize">{project.currentStage || 'facts'}</p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700">Tags</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(project.tags || []).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700">Created</p>
                  <p className="text-sm text-gray-900">
                    {new Date(project.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-700">Last Updated</p>
                  <p className="text-sm text-gray-900">
                    {new Date(project.lastUpdated).toLocaleDateString()}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start">
                  <FileText className="w-4 h-4 mr-2" />
                  Export Project
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Lightbulb className="w-4 h-4 mr-2" />
                  Get AI Insights
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}