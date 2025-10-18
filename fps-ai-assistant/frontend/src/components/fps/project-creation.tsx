// Project Creation Component for FPS AI Assistant
// Handles new project setup and initialization

export interface ProjectTemplate {
  id: string
  name: string
  description: string
  category: 'business' | 'personal' | 'technical' | 'strategic'
  estimatedDuration: string
  complexity: 'low' | 'medium' | 'high'
  icon: string
}

export interface ProjectCreationProps {
  onProjectCreate?: (project: any) => void
  onCancel?: () => void
  className?: string
}

export function createProjectCreation(props: ProjectCreationProps): string {
  const { onProjectCreate, onCancel, className = '' } = props

  const templates: ProjectTemplate[] = [
    {
      id: 'customer-service',
      name: 'Customer Service Improvement',
      description: 'Improve customer satisfaction and service quality',
      category: 'business',
      estimatedDuration: '4-6 weeks',
      complexity: 'medium',
      icon: '🎧'
    },
    {
      id: 'product-launch',
      name: 'Product Launch Planning',
      description: 'Plan and execute a successful product launch',
      category: 'business',
      estimatedDuration: '8-12 weeks',
      complexity: 'high',
      icon: '🚀'
    },
    {
      id: 'process-optimization',
      name: 'Process Optimization',
      description: 'Streamline workflows and improve efficiency',
      category: 'technical',
      estimatedDuration: '6-8 weeks',
      complexity: 'medium',
      icon: '⚙️'
    },
    {
      id: 'team-building',
      name: 'Team Development',
      description: 'Enhance team collaboration and performance',
      category: 'personal',
      estimatedDuration: '3-4 weeks',
      complexity: 'low',
      icon: '👥'
    },
    {
      id: 'strategic-planning',
      name: 'Strategic Planning',
      description: 'Develop long-term strategic direction',
      category: 'strategic',
      estimatedDuration: '10-12 weeks',
      complexity: 'high',
      icon: '🎯'
    },
    {
      id: 'custom',
      name: 'Custom Project',
      description: 'Start with a blank slate for your specific needs',
      category: 'business',
      estimatedDuration: 'Variable',
      complexity: 'medium',
      icon: '✨'
    }
  ]

  return `
    <div class="project-creation ${className}">
      <div class="max-w-4xl mx-auto">
        <div class="text-center mb-8">
          <h1 class="text-3xl font-bold text-gray-900 mb-4">Create New FPS Project</h1>
          <p class="text-lg text-gray-600">
            Start your critical thinking journey with AI-powered guidance
          </p>
        </div>

        <!-- Project Templates -->
        <div class="mb-8">
          <h2 class="text-xl font-semibold text-gray-900 mb-6">Choose a Template</h2>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            ${templates.map(template => `
              <div class="border border-gray-200 rounded-lg p-6 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer">
                <div class="flex items-center space-x-3 mb-4">
                  <div class="w-12 h-12 rounded-lg flex items-center justify-center text-xl">
                    ${template.icon}
                  </div>
                  <div>
                    <h3 class="font-semibold text-gray-900">${template.name}</h3>
                    <p class="text-sm text-gray-600">${template.category}</p>
                  </div>
                </div>

                <p class="text-sm text-gray-600 mb-4">${template.description}</p>

                <div class="flex items-center justify-between text-xs text-gray-500">
                  <span>⏱️ ${template.estimatedDuration}</span>
                  <span class="px-2 py-1 bg-gray-100 rounded">
                    ${template.complexity} complexity
                  </span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Manual Project Setup -->
        <div class="bg-white border border-gray-200 rounded-lg p-6">
          <h2 class="text-xl font-semibold text-gray-900 mb-6">Or Create Custom Project</h2>

          <div class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Project Title *</label>
                <input
                  type="text"
                  class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your project title..."
                  required
                />
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option value="business">Business</option>
                  <option value="personal">Personal</option>
                  <option value="technical">Technical</option>
                  <option value="strategic">Strategic</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Project Description *</label>
              <textarea
                class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows="4"
                placeholder="Describe your situation, goals, and what you hope to achieve..."
                required
              ></textarea>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                <select class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option value="low">Low</option>
                  <option value="medium" selected>Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Timeline</label>
                <select class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option value="1-2weeks">1-2 weeks</option>
                  <option value="1month">1 month</option>
                  <option value="2-3months" selected>2-3 months</option>
                  <option value="3-6months">3-6 months</option>
                  <option value="6months+">6+ months</option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">Team Size</label>
                <select class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option value="individual">Just me</option>
                  <option value="small">Small team (2-5)</option>
                  <option value="medium">Medium team (6-15)</option>
                  <option value="large">Large team (15+)</option>
                </select>
              </div>
            </div>

            <!-- Advanced Options (Collapsible) -->
            <div class="border-t border-gray-200 pt-6">
              <button class="flex items-center space-x-2 text-sm font-medium text-blue-600 hover:text-blue-800">
                <span>Advanced Options</span>
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </button>

              <div class="mt-4 space-y-4" style="display: none;">
                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">AI Assistance Level</label>
                  <select class="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="guided">Guided (Recommended)</option>
                    <option value="autonomous">Autonomous</option>
                    <option value="minimal">Minimal</option>
                  </select>
                </div>

                <div>
                  <label class="block text-sm font-medium text-gray-700 mb-2">Data Privacy</label>
                  <div class="space-y-2">
                    <label class="flex items-center">
                      <input type="checkbox" class="rounded" checked />
                      <span class="ml-2 text-sm text-gray-700">Keep my data private and local only</span>
                    </label>
                    <label class="flex items-center">
                      <input type="checkbox" class="rounded" />
                      <span class="ml-2 text-sm text-gray-700">Allow AI learning from anonymized data</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
          <button class="bg-gray-200 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-300">
            Cancel
          </button>

          <div class="space-x-3">
            <button class="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700">
              Save as Draft
            </button>
            <button class="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700">
              Create Project & Start
            </button>
          </div>
        </div>

        <!-- Getting Started Tips -->
        <div class="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 class="font-medium text-blue-900 mb-3">💡 Getting Started Tips</h3>
          <div class="space-y-2 text-sm text-blue-800">
            <p>• Start with a clear, specific situation or challenge you want to address</p>
            <p>• Be prepared to gather relevant documents, data, and information</p>
            <p>• The AI will guide you through each stage of the FPS process</p>
            <p>• Take your time in each stage - quality input leads to better outcomes</p>
          </div>
        </div>
      </div>
    </div>
  `
}

export function ProjectCreation(props: ProjectCreationProps): string {
  return createProjectCreation(props)
}