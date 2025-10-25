'use client'

import React from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Plus, TrendingUp, CheckCircle, Clock, Lightbulb, Activity, Bot, BookOpen, MoreVertical, Trash2 } from 'lucide-react'

export interface DashboardProject {
  id: string
  title: string
  description: string
  status: 'draft' | 'in_progress' | 'completed' | 'archived'
  currentStage: 'facts' | 'problems' | 'solutions'
  progress: {
    facts: number
    problems: number
    solutions: number
  }
  lastUpdated: string
  createdAt: string
  tags: string[]
}

export interface DashboardProps {
  projects: DashboardProject[]
  activeProjects?: number
  completedProjects?: number
  averageCompletion?: number
  onProjectSelect?: (project: DashboardProject) => void
  onProjectCreate?: () => void
  onProjectContinue?: (project: DashboardProject) => void
  onProjectDelete?: (project: DashboardProject) => void
  className?: string
}

export function Dashboard({
  projects,
  activeProjects = 0,
  completedProjects = 0,
  averageCompletion = 0,
  onProjectSelect,
  onProjectCreate,
  onProjectContinue,
  onProjectDelete,
  className = ''
}: DashboardProps) {
  const recentProjects = projects.slice(0, 6) // Show 6 most recent

  return (
    <div className={`dashboard ${className}`}>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
            <p className="text-gray-600">Manage your FPS projects and track progress</p>
          </div>

          <Button onClick={onProjectCreate} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Projects</p>
                <p className="text-2xl font-bold text-gray-900">{activeProjects}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                <CheckCircle className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">{completedProjects}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center mr-3">
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">In Progress</p>
                <p className="text-2xl font-bold text-gray-900">{activeProjects}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
                <Activity className="w-4 h-4 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Avg. Completion</p>
                <p className="text-2xl font-bold text-gray-900">{averageCompletion}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Projects List */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Your Projects</CardTitle>
            </CardHeader>
            <CardContent>
              {recentProjects.length > 0 ? (
                <div className="space-y-4">
                  {recentProjects.map(project => (
                    <Card key={project.id} className="cursor-pointer hover:border-blue-300 transition-colors" onClick={() => onProjectSelect?.(project)}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h3 className="font-medium text-gray-900 mb-1">{project.title}</h3>
                            <p className="text-sm text-gray-600 mb-2">{project.description}</p>

                            <div className="flex items-center space-x-2 mb-3">
                              {project.tags.map(tag => (
                                <Badge key={tag} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>

                            {/* Progress Bar */}
                            <div className="mb-3">
                              <div className="flex justify-between text-xs text-gray-600 mb-1">
                                <span>Progress</span>
                                <span>{Math.round((project.progress.facts + project.progress.problems + project.progress.solutions) / 3)}%</span>
                              </div>
                              <Progress
                                value={(project.progress.facts + project.progress.problems + project.progress.solutions) / 3}
                                className="h-1.5"
                              />
                            </div>
                          </div>

                          <div className="ml-4 text-right">
                            <Badge variant="outline" className="mb-2">
                              {project.currentStage}
                            </Badge>
                            <p className="text-xs text-gray-500">
                              Updated {new Date(project.lastUpdated).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4 text-sm text-gray-600">
                            <span>Facts: {project.progress.facts}%</span>
                            <span>Problems: {project.progress.problems}%</span>
                            <span>Solutions: {project.progress.solutions}%</span>
                          </div>

                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-800"
                              onClick={(e) => {
                                e.stopPropagation()
                                onProjectDelete?.(project)
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-blue-600 hover:text-blue-800"
                              onClick={() => onProjectContinue?.(project)}
                            >
                              Continue →
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl">📋</span>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h3>
                  <p className="text-gray-600 mb-6">Create your first FPS project to get started with AI-powered critical thinking.</p>
                  <Button onClick={onProjectCreate} className="bg-blue-600 hover:bg-blue-700">
                    Create Your First Project
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start" onClick={onProjectCreate}>
                <div className="flex items-center space-x-3">
                  <Plus className="w-4 h-4" />
                  <div className="text-left">
                    <p className="font-medium">New Project</p>
                    <p className="text-sm text-gray-600">Start a new FPS analysis</p>
                  </div>
                </div>
              </Button>

              <Link href="/dashboard/ai-config">
                <Button variant="outline" className="w-full justify-start">
                  <div className="flex items-center space-x-3">
                    <Bot className="w-4 h-4" />
                    <div className="text-left">
                      <p className="font-medium">AI Configuration</p>
                      <p className="text-sm text-gray-600">Manage models and API keys</p>
                    </div>
                  </div>
                </Button>
              </Link>

              <Button variant="outline" className="w-full justify-start">
                <div className="flex items-center space-x-3">
                  <BookOpen className="w-4 h-4" />
                  <div className="text-left">
                    <p className="font-medium">Templates</p>
                    <p className="text-sm text-gray-600">Browse project templates</p>
                  </div>
                </div>
              </Button>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-green-400 rounded-full mt-2"></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">Completed facts collection for "Customer Service Improvement"</p>
                    <p className="text-xs text-gray-600">2 hours ago</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-blue-400 rounded-full mt-2"></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">Started problem analysis for "Product Launch"</p>
                    <p className="text-xs text-gray-600">1 day ago</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-purple-400 rounded-full mt-2"></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">Created new project "Team Restructuring"</p>
                    <p className="text-xs text-gray-600">3 days ago</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Insights */}
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center">
                <Lightbulb className="w-4 h-4 mr-2" />
                AI Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <p className="text-blue-800">Your problem-solving velocity has increased by 23% this month</p>
                </div>

                <div className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <p className="text-blue-800">Consider focusing on customer service projects for maximum impact</p>
                </div>

                <div className="flex items-start space-x-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <p className="text-blue-800">You have 3 projects ready for the solutions stage</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}