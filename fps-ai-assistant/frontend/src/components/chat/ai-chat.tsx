// AI Chat Component for FPS AI Assistant
// Provides conversational AI interface with context awareness

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: string
  metadata?: {
    stage?: 'facts' | 'problems' | 'solutions'
    confidence?: number
    sources?: string[]
    suggestions?: string[]
  }
}

export interface ChatSession {
  id: string
  projectId: string
  title: string
  messages: ChatMessage[]
  currentStage: 'facts' | 'problems' | 'solutions'
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AIChatProps {
  session?: ChatSession
  onMessageSend?: (message: string) => void
  onSessionCreate?: () => void
  className?: string
}

export function createAIChat(props: AIChatProps): string {
  const { session, onMessageSend, onSessionCreate, className = '' } = props

  return `
    <div class="ai-chat ${className}">
      <div class="bg-white rounded-lg shadow-lg border border-gray-200 h-96 flex flex-col">
        <!-- Chat Header -->
        <div class="p-4 border-b border-gray-200">
          <div class="flex items-center justify-between">
            <div class="flex items-center space-x-3">
              <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span class="text-blue-600 font-semibold text-sm">AI</span>
              </div>
              <div>
                <h3 class="font-medium text-gray-900">AI Assistant</h3>
                <p class="text-sm text-gray-600">Context-aware guidance for your FPS project</p>
              </div>
            </div>

            <div class="flex items-center space-x-2">
              <span class="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                Online
              </span>
              <button class="text-gray-400 hover:text-gray-600">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>

        <!-- Messages Area -->
        <div class="flex-1 p-4 overflow-y-auto space-y-4" id="chat-messages">
          ${session && session.messages.length > 0 ? session.messages.map(message => `
            <div class="flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}">
              <div class="max-w-xs lg:max-w-md ${message.role === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'} rounded-lg p-3">
                <p class="text-sm">${message.content}</p>

                ${message.metadata?.stage ? `
                  <div class="mt-2 flex items-center space-x-2">
                    <span class="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                      ${message.metadata.stage}
                    </span>
                    ${message.metadata.confidence ? `
                      <span class="text-xs text-gray-600">
                        ${Math.round(message.metadata.confidence)}% confidence
                      </span>
                    ` : ''}
                  </div>
                ` : ''}

                <div class="text-xs mt-2 opacity-70">
                  ${new Date(message.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          `).join('') : `
            <div class="text-center py-8">
              <div class="w-12 h-12 bg-blue-100 rounded-full mx-auto mb-3 flex items-center justify-center">
                <span class="text-xl">🤖</span>
              </div>
              <p class="text-gray-600 mb-2">AI Assistant Ready</p>
              <p class="text-sm text-gray-500">Ask me anything about your FPS project</p>
            </div>
          `}
        </div>

        <!-- Typing Indicator -->
        <div class="px-4 py-2 border-t border-gray-100" id="typing-indicator" style="display: none;">
          <div class="flex items-center space-x-2">
            <div class="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
              <span class="text-blue-600 text-xs font-bold">AI</span>
            </div>
            <div class="flex space-x-1">
              <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.1s"></div>
              <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.2s"></div>
            </div>
          </div>
        </div>

        <!-- Message Input -->
        <div class="p-4 border-t border-gray-200">
          <div class="flex space-x-3">
            <div class="flex-1">
              <input
                type="text"
                placeholder="Ask me about your project, facts, problems, or solutions..."
                class="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                id="message-input"
              />
            </div>

            <button
              class="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              id="send-button"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
              </svg>
            </button>
          </div>

          <!-- Quick Suggestions -->
          <div class="mt-3 flex flex-wrap gap-2">
            <button class="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full hover:bg-gray-200">
              How do I identify root causes?
            </button>
            <button class="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full hover:bg-gray-200">
              What makes a good problem statement?
            </button>
            <button class="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full hover:bg-gray-200">
              How to evaluate solutions?
            </button>
          </div>
        </div>
      </div>

      <!-- Chat Sidebar (Optional) -->
      <div class="ml-4 w-64 bg-white rounded-lg shadow-lg border border-gray-200" style="display: none;">
        <div class="p-4 border-b border-gray-200">
          <h4 class="font-medium text-gray-900">Chat Sessions</h4>
        </div>

        <div class="p-4">
          <div class="space-y-2">
            <div class="p-2 bg-blue-50 border border-blue-200 rounded">
              <p class="text-sm font-medium text-blue-900">Customer Service Project</p>
              <p class="text-xs text-blue-700">2 minutes ago</p>
            </div>

            <div class="p-2 border border-gray-200 rounded hover:bg-gray-50 cursor-pointer">
              <p class="text-sm text-gray-900">Product Launch Planning</p>
              <p class="text-xs text-gray-600">1 hour ago</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
}

export function AIChat(props: AIChatProps): string {
  return createAIChat(props)
}