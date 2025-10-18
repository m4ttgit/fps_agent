// Stage Navigation Component for FPS AI Assistant
// Provides navigation between Facts, Problems, and Solutions stages

export interface StageNavigationProps {
  currentStage: 'facts' | 'problems' | 'solutions'
  progress: {
    facts: number
    problems: number
    solutions: number
  }
  canNavigateTo?: {
    facts: boolean
    problems: boolean
    solutions: boolean
  }
  onStageChange?: (stage: 'facts' | 'problems' | 'solutions') => void
  className?: string
}

export function createStageNavigation(props: StageNavigationProps): string {
  const {
    currentStage,
    progress,
    canNavigateTo = { facts: true, problems: true, solutions: true },
    onStageChange,
    className = ''
  } = props

  const stages = [
    {
      id: 'facts',
      name: 'Facts',
      icon: '📋',
      color: 'blue',
      progress: progress.facts,
      enabled: canNavigateTo.facts
    },
    {
      id: 'problems',
      name: 'Problems',
      icon: '🔍',
      color: 'amber',
      progress: progress.problems,
      enabled: canNavigateTo.problems
    },
    {
      id: 'solutions',
      name: 'Solutions',
      icon: '💡',
      color: 'green',
      progress: progress.solutions,
      enabled: canNavigateTo.solutions
    }
  ]

  return `
    <div class="stage-navigation ${className}">
      <div class="flex items-center justify-center space-x-8">
        ${stages.map((stage, index) => `
          <div class="flex items-center">
            <!-- Stage Step -->
            <div class="flex flex-col items-center">
              <button
                class="w-12 h-12 rounded-full flex items-center justify-center text-lg font-medium transition-all ${
                  currentStage === stage.id
                    ? `bg-${stage.color}-600 text-white`
                    : stage.progress > 0
                      ? `bg-green-600 text-white`
                      : stage.enabled
                        ? 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                } ${!stage.enabled ? 'cursor-not-allowed' : 'cursor-pointer'}"
                ${stage.enabled && onStageChange ? `onclick="${onStageChange.toString().replace('stage', "'${stage.id}'")}")` : ''}
                ${!stage.enabled ? 'disabled' : ''}
              >
                ${currentStage === stage.id ? stage.icon : stage.progress > 0 ? '✓' : index + 1}
              </button>

              <div class="mt-3 text-center">
                <div class="text-sm font-medium ${currentStage === stage.id ? `text-${stage.color}-600` : 'text-gray-900'}">
                  ${stage.name}
                </div>
                <div class="text-xs text-gray-500">
                  ${stage.progress}% complete
                </div>
              </div>

              <!-- Progress Ring -->
              <div class="mt-2 relative">
                <svg class="w-16 h-16 transform -rotate-90" viewBox="0 0 36 36">
                  <!-- Background circle -->
                  <path
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#e5e7eb"
                    stroke-width="2"
                  />
                  <!-- Progress circle -->
                  <path
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="#${stage.progress > 0 ? (stage.progress === 100 ? '10b981' : stage.color === 'blue' ? '3b82f6' : stage.color === 'amber' ? 'f59e0b' : '10b981') : 'e5e7eb'}"
                    stroke-width="2"
                    stroke-dasharray="${stage.progress}, 100"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
            </div>

            <!-- Connector Line -->
            ${index < stages.length - 1 ? `
              <div class="mx-4 w-8 h-0.5 ${
                (() => {
                  const nextStage = stages[index + 1];
                  return nextStage && nextStage.progress > 0 ? 'bg-green-400' : 'bg-gray-200';
                })()
              }"></div>
            ` : ''}
          </div>
        `).join('')}
      </div>

      <!-- Stage Actions -->
      <div class="mt-8 flex items-center justify-between">
        <div class="flex items-center space-x-4">
          ${currentStage !== 'facts' ? `
            <button class="flex items-center space-x-2 text-gray-600 hover:text-gray-900">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path>
              </svg>
              <span>Previous</span>
            </button>
          ` : ''}

          <div class="text-sm text-gray-600">
            Stage ${stages.findIndex(s => s.id === currentStage) + 1} of ${stages.length}: ${stages.find(s => s.id === currentStage)?.name}
          </div>
        </div>

        <div class="flex items-center space-x-4">
          ${currentStage !== 'solutions' ? `
            <button class="flex items-center space-x-2 text-blue-600 hover:text-blue-800">
              <span>Next</span>
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </button>
          ` : ''}

          <button class="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">
            Complete Stage
          </button>
        </div>
      </div>

      <!-- Stage Help -->
      <div class="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div class="flex items-start space-x-3">
          <div class="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
            <span class="text-blue-600 text-xs">💡</span>
          </div>
          <div>
            <h4 class="text-sm font-medium text-blue-900 mb-1">
              ${currentStage === 'facts' ? 'Facts Collection Tips' :
                currentStage === 'problems' ? 'Problem Analysis Tips' :
                'Solution Development Tips'}
            </h4>
            <p class="text-sm text-blue-800">
              ${currentStage === 'facts'
                ? 'Gather comprehensive information from multiple sources. Include both quantitative data and qualitative insights.'
                : currentStage === 'problems'
                  ? 'Focus on root causes rather than symptoms. Use the "5 Whys" technique to dig deeper.'
                  : 'Generate multiple solution options before evaluating. Consider both short-term fixes and long-term strategies.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  `
}

export function StageNavigation(props: StageNavigationProps): string {
  return createStageNavigation(props)
}