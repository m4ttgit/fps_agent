// Main FPS Workflow Component
// Orchestrates the complete Facts, Problems, Solutions workflow

export interface Project {
  id: string
  title: string
  description: string
  status: 'draft' | 'in_progress' | 'completed'
  currentStage: 'facts' | 'problems' | 'solutions'
  createdAt: string
  updatedAt: string
  progress: {
    facts: number // 0-100
    problems: number // 0-100
    solutions: number // 0-100
  }
}

export interface FPSWorkflowProps {
  project?: Project
  onProjectCreate?: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => void
  onStageComplete?: (stage: 'facts' | 'problems' | 'solutions', data: any) => void
  className?: string
}

export function createFPSWorkflow(props: FPSWorkflowProps): string {
  const { project, onProjectCreate, onStageComplete, className = '' } = props

  return `
    <div class="fps-workflow ${className}">
      <!-- Project Header -->
      <div class="mb-8">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-3xl font-bold text-gray-900 mb-2">
              ${project?.title || 'New FPS Project'}
            </h1>
            <p class="text-gray-600">
              ${project?.description || 'AI-powered critical thinking and decision-making framework'}
            </p>
          </div>

          <div class="flex items-center space-x-4">
            <div class="text-right">
              <div class="text-sm text-gray-500">Progress</div>
              <div class="text-2xl font-bold text-blue-600">
                ${Math.round(((project?.progress.facts || 0) + (project?.progress.problems || 0) + (project?.progress.solutions || 0)) / 3)}%
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Progress Indicator -->
      <div class="mb-8">
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center space-x-4">
            <div class="flex items-center space-x-2">
              <div class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                project?.currentStage === 'facts'
                  ? 'bg-blue-600 text-white'
                  : (project?.progress.facts || 0) > 0
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-200 text-gray-600'
              }">
                ${project?.currentStage === 'facts' ? '📋' : (project?.progress.facts || 0) > 0 ? '✓' : '1'}
              </div>
              <span class="font-medium ${project?.currentStage === 'facts' ? 'text-blue-600' : 'text-gray-900'}">
                Facts
              </span>
            </div>

            <div class="w-8 h-0.5 bg-gray-200"></div>

            <div class="flex items-center space-x-2">
              <div class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                project?.currentStage === 'problems'
                  ? 'bg-amber-600 text-white'
                  : (project?.progress.problems || 0) > 0
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-200 text-gray-600'
              }">
                ${project?.currentStage === 'problems' ? '🔍' : (project?.progress.problems || 0) > 0 ? '✓' : '2'}
              </div>
              <span class="font-medium ${project?.currentStage === 'problems' ? 'text-amber-600' : 'text-gray-900'}">
                Problems
              </span>
            </div>

            <div class="w-8 h-0.5 bg-gray-200"></div>

            <div class="flex items-center space-x-2">
              <div class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                project?.currentStage === 'solutions'
                  ? 'bg-green-600 text-white'
                  : (project?.progress.solutions || 0) > 0
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-200 text-gray-600'
              }">
                ${project?.currentStage === 'solutions' ? '💡' : (project?.progress.solutions || 0) > 0 ? '✓' : '3'}
              </div>
              <span class="font-medium ${project?.currentStage === 'solutions' ? 'text-green-600' : 'text-gray-900'}">
                Solutions
              </span>
            </div>
          </div>
        </div>

        <!-- Progress Bars -->
        <div class="space-y-2">
          <div>
            <div class="flex justify-between text-sm mb-1">
              <span class="text-gray-600">Facts Collection</span>
              <span class="font-medium">${project?.progress.facts || 0}%</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div class="bg-blue-600 h-2 rounded-full transition-all duration-300" style="width: ${project?.progress.facts || 0}%"></div>
            </div>
          </div>

          <div>
            <div class="flex justify-between text-sm mb-1">
              <span class="text-gray-600">Problem Analysis</span>
              <span class="font-medium">${project?.progress.problems || 0}%</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div class="bg-amber-600 h-2 rounded-full transition-all duration-300" style="width: ${project?.progress.problems || 0}%"></div>
            </div>
          </div>

          <div>
            <div class="flex justify-between text-sm mb-1">
              <span class="text-gray-600">Solution Development</span>
              <span class="font-medium">${project?.progress.solutions || 0}%</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div class="bg-green-600 h-2 rounded-full transition-all duration-300" style="width: ${project?.progress.solutions || 0}%"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Current Stage Content -->
      <div class="stage-content">
        ${project?.currentStage === 'facts' ? `
          <!-- Facts Stage Placeholder -->
          <div class="text-center py-12">
            <div class="w-16 h-16 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
              <span class="text-2xl">📋</span>
            </div>
            <h3 class="text-xl font-semibold text-gray-900 mb-2">Ready to Collect Facts</h3>
            <p class="text-gray-600 mb-6">Start by gathering and organizing information about your situation.</p>
            <button class="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700">
              Begin Facts Collection
            </button>
          </div>
        ` : project?.currentStage === 'problems' ? `
          <!-- Problems Stage Placeholder -->
          <div class="text-center py-12">
            <div class="w-16 h-16 bg-amber-100 rounded-full mx-auto mb-4 flex items-center justify-center">
              <span class="text-2xl">🔍</span>
            </div>
            <h3 class="text-xl font-semibold text-gray-900 mb-2">Ready for Problem Analysis</h3>
            <p class="text-gray-600 mb-6">Analyze your facts to identify root causes and define clear problems.</p>
            <button class="bg-amber-600 text-white px-6 py-3 rounded-md hover:bg-amber-700">
              Begin Problem Analysis
            </button>
          </div>
        ` : project?.currentStage === 'solutions' ? `
          <!-- Solutions Stage Placeholder -->
          <div class="text-center py-12">
            <div class="w-16 h-16 bg-green-100 rounded-full mx-auto mb-4 flex items-center justify-center">
              <span class="text-2xl">💡</span>
            </div>
            <h3 class="text-xl font-semibold text-gray-900 mb-2">Ready for Solution Development</h3>
            <p class="text-gray-600 mb-6">Generate and evaluate solutions for your identified problems.</p>
            <button class="bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700">
              Begin Solution Development
            </button>
          </div>
        ` : `
          <!-- No Project State -->
          <div class="text-center py-12">
            <div class="w-16 h-16 bg-gray-100 rounded-full mx-auto mb-4 flex items-center justify-center">
              <span class="text-2xl">🚀</span>
            </div>
            <h3 class="text-xl font-semibold text-gray-900 mb-2">Start Your FPS Journey</h3>
            <p class="text-gray-600 mb-6">Create a new project to begin the Facts, Problems, Solutions workflow.</p>
            <button class="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700">
              Create New Project
            </button>
          </div>
        `}
      </div>

      <!-- Quick Actions Sidebar -->
      <div class="fixed right-4 top-1/2 transform -translate-y-1/2 bg-white rounded-lg shadow-lg border border-gray-200 p-4 space-y-3" style="display: none;">
        <h4 class="font-medium text-gray-900 mb-3">Quick Actions</h4>

        <button class="w-full text-left p-2 rounded-md hover:bg-gray-50 text-sm">
          💾 Save Draft
        </button>

        <button class="w-full text-left p-2 rounded-md hover:bg-gray-50 text-sm">
          📋 View Summary
        </button>

        <button class="w-full text-left p-2 rounded-md hover:bg-gray-50 text-sm">
          🤖 AI Assistant
        </button>

        <button class="w-full text-left p-2 rounded-md hover:bg-gray-50 text-sm">
          📊 Export Data
        </button>
      </div>

      <!-- Project Creation Modal (if no project) -->
      ${!project ? `
        <div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div class="bg-white rounded-lg max-w-md w-full p-6">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">Create New Project</h3>

            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Project Title</label>
                <input
                  type="text"
                  class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Customer Service Improvement"
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows="3"
                  placeholder="Brief description of your project..."
                ></textarea>
              </div>
            </div>

            <div class="flex space-x-3 mt-6">
              <button class="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700">
                Create Project
              </button>
              <button class="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-300">
                Cancel
              </button>
            </div>
          </div>
        </div>
      ` : ''}
    </div>
  `
}

export function FPSWorkflow(props: FPSWorkflowProps): string {
  return createFPSWorkflow(props)
}