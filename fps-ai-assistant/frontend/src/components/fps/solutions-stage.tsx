// Solutions Stage Component for FPS AI Assistant
// Handles solution ideation, feasibility evaluation, and action plan generation

'use client'

import React, { useState, useEffect } from 'react'
import {
  Solution,
  FeasibilityScore,
  ImpactScore,
  EffortScore,
  Risk,
  ActionItem,
  GenerateSolutionsRequest
} from '@/lib/api/solutions'
import { solutionsAPI } from '@/lib/api/solutions'

// Solutions Stage Main Component
export interface SolutionsStageProps {
  projectId: string
  problems: any[] // From previous stage
  onComplete?: (solutions: Solution[]) => void
  className?: string
}

export function SolutionsStage({ projectId, problems, onComplete, className = '' }: SolutionsStageProps) {
  // State for solutions
  const [solutions, setSolutions] = useState<Solution[]>([])
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)

  // State for custom solution form
  const [showCustomForm, setShowCustomForm] = useState(false)
  const [customTitle, setCustomTitle] = useState('')
  const [customDescription, setCustomDescription] = useState('')
  const [customCategory, setCustomCategory] = useState('technology')

  // State for AI generation
  const [selectedProblem, setSelectedProblem] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')

  // Generate unique ID
  const generateId = () => Math.random().toString(36).substr(2, 9)

  // Load existing solutions on component mount
  useEffect(() => {
    loadSolutions()
  }, [projectId])

  // Load solutions from API
  const loadSolutions = async () => {
    try {
      setLoading(true)
      const existingSolutions = await solutionsAPI.getSolutions(projectId)
      setSolutions(existingSolutions)
    } catch (error) {
      console.error('Error loading solutions:', error)
    } finally {
      setLoading(false)
    }
  }

  // Handle generating AI solutions
  const handleGenerateSolutions = async () => {
    if (!selectedProblem) {
      alert('Please select a problem to solve')
      return
    }

    try {
      setGenerating(true)

      const request: GenerateSolutionsRequest = {
        projectId,
        problems: [selectedProblem],
        category: selectedCategory || undefined
      }

      const newSolution = await solutionsAPI.generateSolutions(request)
      setSolutions(prev => [...prev, newSolution])

    } catch (error) {
      console.error('Error generating solutions:', error)
      alert('Failed to generate solutions. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  // Handle adding custom solution
  const handleAddCustomSolution = async () => {
    if (!customTitle.trim() || !customDescription.trim()) {
      alert('Please fill in all required fields')
      return
    }

    try {
      const newSolution: Omit<Solution, 'id' | 'createdAt' | 'updatedAt'> = {
        title: customTitle.trim(),
        description: customDescription.trim(),
        category: customCategory,
        feasibility: {
          technical: 7,
          financial: 7,
          operational: 7,
          overall: 7,
          reasoning: 'Custom solution - feasibility to be evaluated'
        },
        impact: {
          shortTerm: 5,
          longTerm: 7,
          scope: 'team',
          metrics: ['To be defined']
        },
        effort: {
          time: 4,
          resources: 2,
          cost: 5000,
          complexity: 'medium'
        },
        risks: [],
        actionPlan: [],
        status: 'proposed',
        projectId
      }

      const createdSolution = await solutionsAPI.createSolution(newSolution)
      setSolutions(prev => [...prev, createdSolution])

      // Clear form
      setCustomTitle('')
      setCustomDescription('')
      setCustomCategory('technology')
      setShowCustomForm(false)

    } catch (error) {
      console.error('Error creating custom solution:', error)
      alert('Failed to create solution. Please try again.')
    }
  }

  // Handle continue to next stage
  const handleContinue = () => {
    if (onComplete) {
      onComplete(solutions)
    }
  }

  // Save draft functionality
  const handleSaveDraft = () => {
    const draftData = {
      projectId,
      solutions,
      savedAt: new Date().toISOString()
    }

    localStorage.setItem(`fps_solutions_draft_${projectId}`, JSON.stringify(draftData))
    alert('Draft saved successfully!')
  }

  // Load draft on component mount
  useEffect(() => {
    const savedDraft = localStorage.getItem(`fps_solutions_draft_${projectId}`)
    if (savedDraft) {
      try {
        const draftData = JSON.parse(savedDraft)
        if (draftData.solutions) {
          setSolutions(draftData.solutions)
        }
      } catch (error) {
        console.error('Error loading draft:', error)
      }
    }
  }, [projectId])

  return (
    <div className={`solutions-stage ${className}`}>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Solution Development</h2>
        <p className="text-gray-600">Generate and evaluate solutions for your identified problems</p>
      </div>

      {/* Solution Ideation Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Solution Ideation</h3>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* AI Solution Generator */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Problem to Solve</label>
              <select
                value={selectedProblem}
                onChange={(e) => setSelectedProblem(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="">Choose a problem...</option>
                {problems.map((problem, index) => (
                  <option key={index} value={problem.title}>
                    {problem.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleGenerateSolutions}
              disabled={generating || !selectedProblem}
              className="w-full bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 disabled:bg-gray-300"
            >
              {generating ? 'Generating...' : 'Generate AI Solutions'}
            </button>

            {/* Solution Categories */}
            <div className="space-y-3">
              <h4 className="font-medium text-gray-900">Solution Categories</h4>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'people', name: 'People', icon: 'Users', description: 'Hiring, training, team structure' },
                  { id: 'process', name: 'Process', icon: 'Workflow', description: 'Workflow, procedures, automation' },
                  { id: 'technology', name: 'Technology', icon: 'Tools', description: 'Tools, systems, platforms' },
                  { id: 'strategy', name: 'Strategy', icon: 'Strategy', description: 'Business model, market approach' }
                ].map(category => (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`p-3 border rounded-lg hover:bg-gray-50 text-left transition-colors ${
                      selectedCategory === category.id
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-sm font-medium text-gray-600">[{category.icon}]</span>
                      <span className="font-medium text-sm">{category.name}</span>
                    </div>
                    <p className="text-xs text-gray-600">{category.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Generated Solutions */}
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Generated Solutions ({solutions.length})</h4>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {solutions.length === 0 ? (
                <p className="text-gray-500 text-sm">No solutions generated yet.</p>
              ) : (
                solutions.map(solution => (
                  <div key={solution.id} className="p-4 border border-green-200 bg-green-50 rounded-lg">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h5 className="font-medium text-green-900 mb-1">{solution.title}</h5>
                        <p className="text-sm text-green-700 mb-2">{solution.description}</p>
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded capitalize">
                            {solution.category}
                          </span>
                          <span className={`px-2 py-1 text-xs rounded ${
                            solution.status === 'proposed'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {solution.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-gray-600">Feasibility:</span>
                        <div className="flex items-center space-x-1 mt-1">
                          <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                            <div
                              className="bg-green-500 h-1.5 rounded-full"
                              style={{width: `${solution.feasibility.overall * 10}%`}}
                            ></div>
                          </div>
                          <span className="font-medium">{solution.feasibility.overall}/10</span>
                        </div>
                      </div>

                      <div>
                        <span className="text-gray-600">Impact:</span>
                        <div className="flex items-center space-x-1 mt-1">
                          <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                            <div
                              className="bg-blue-500 h-1.5 rounded-full"
                              style={{width: `${((solution.impact.shortTerm + solution.impact.longTerm) / 2) * 10}%`}}
                            ></div>
                          </div>
                          <span className="font-medium">
                            {Math.round((solution.impact.shortTerm + solution.impact.longTerm) / 2)}/10
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="text-gray-600">Effort:</span>
                        <div className="flex items-center space-x-1 mt-1">
                          <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                            <div
                              className="bg-yellow-500 h-1.5 rounded-full"
                              style={{width: `${(solution.effort.time / 12) * 100}%`}}
                            ></div>
                          </div>
                          <span className="font-medium">{solution.effort.time}w</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Manual Solution Input */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Add Custom Solution</h3>
          <button
            onClick={() => setShowCustomForm(!showCustomForm)}
            className="text-green-600 hover:text-green-800 text-sm font-medium"
          >
            {showCustomForm ? 'Cancel' : '+ Add Custom Solution'}
          </button>
        </div>

        {showCustomForm && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Solution Title</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="Brief, descriptive title for your solution"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
              <textarea
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent"
                rows={3}
                placeholder="Detailed description of the proposed solution..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500"
                >
                  <option value="people">People</option>
                  <option value="process">Process</option>
                  <option value="technology">Technology</option>
                  <option value="strategy">Strategy</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleAddCustomSolution}
              className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700"
            >
              Add Solution
            </button>
          </div>
        )}
      </div>

      {/* AI Analysis Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Analysis</h3>
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-green-600 font-semibold text-sm">AI</span>
            </div>
            <div>
              <p className="text-sm text-gray-600">
                {generating
                  ? 'Generating solutions and evaluating feasibility...'
                  : 'Ready to generate AI-powered solutions based on your problems'
                }
              </p>
            </div>
          </div>

          {generating && (
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-600">Analyzing problem-solution fit</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-600">Evaluating implementation feasibility</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-600">Generating detailed action plans</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-6 border-t border-gray-200">
        <button
          onClick={handleSaveDraft}
          className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300"
        >
          Save Draft
        </button>

        <div className="space-x-3">
          <button
            onClick={handleContinue}
            className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700"
          >
            Continue to Implementation
          </button>
        </div>
      </div>
    </div>
  )
}