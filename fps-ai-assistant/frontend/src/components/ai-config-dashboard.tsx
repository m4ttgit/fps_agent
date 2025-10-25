'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from './ui/badge'
import { Separator } from './ui/separator'

interface AIModel {
  provider: string
  model_name: string
  model_type: string
  display_name: string
  description: string
  recommended: boolean
}

interface APIKeyConfig {
  provider: string
  key_name: string
  display_name: string
  description: string
  required: boolean
  configured: boolean
}

interface AIProvider {
  id: string
  name: string
  description: string
  models: {
    text: string[]
    vision: string[]
    embedding: string[]
  }
  recommended: boolean
  setup_guide: string
}

export function AIConfigDashboard() {
  const [models, setModels] = useState<AIModel[]>([])
  const [apiKeys, setApiKeys] = useState<APIKeyConfig[]>([])
  const [providers, setProviders] = useState<AIProvider[]>([])
  const [currentConfig, setCurrentConfig] = useState<any>({})

  // Form state
  const [selectedTextModel, setSelectedTextModel] = useState('')
  const [selectedVisionModel, setSelectedVisionModel] = useState('')
  const [selectedEmbeddingModel, setSelectedEmbeddingModel] = useState('')

  // API Key form state
  const [googleApiKey, setGoogleApiKey] = useState('')
  const [openRouterApiKey, setOpenRouterApiKey] = useState('')
  const [openAIApiKey, setOpenAIApiKey] = useState('')
  const [anthropicApiKey, setAnthropicApiKey] = useState('')

  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')

  // Load initial data
  useEffect(() => {
    loadConfiguration()
  }, [])

  const loadConfiguration = async () => {
    try {
      console.log('Loading configuration from API...')

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      const [modelsRes, keysRes, providersRes, configRes] = await Promise.all([
        fetch(`${baseUrl}/api/config/models`),
        fetch(`${baseUrl}/api/config/api-keys`),
        fetch(`${baseUrl}/api/config/providers`),
        fetch(`${baseUrl}/api/config/current`)
      ])

      console.log('Models response status:', modelsRes.status)
      console.log('API keys response status:', keysRes.status)
      console.log('Providers response status:', providersRes.status)
      console.log('Config response status:', configRes.status)

      if (modelsRes.ok) {
        const modelsData = await modelsRes.json()
        setModels(modelsData)
        console.log('Loaded models:', modelsData)
      } else {
        console.error('Failed to load models:', modelsRes.status, modelsRes.statusText)
        // Set empty array - no fallback models needed since backend handles this
        setModels([])
        console.log('No models available from API')
      }

      if (keysRes.ok) {
        const keysData = await keysRes.json()
        setApiKeys(keysData)
        console.log('Loaded API keys:', keysData)
      } else {
        console.error('Failed to load API keys:', keysRes.status, keysRes.statusText)
      }

      if (providersRes.ok) {
        const providersData = await providersRes.json()
        setProviders(providersData)
        console.log('Loaded providers:', providersData)
      } else {
        console.error('Failed to load providers:', providersRes.status, providersRes.statusText)
      }

      if (configRes.ok) {
        const configData = await configRes.json()
        setCurrentConfig(configData)
        console.log('Loaded current config:', configData)

        // Set current selections if available
        if (configData.models) {
          setSelectedTextModel(configData.models.text_model || '')
          setSelectedVisionModel(configData.models.vision_model || '')
          setSelectedEmbeddingModel(configData.models.embedding_model || '')
        }
      } else {
        console.error('Failed to load current config:', configRes.status, configRes.statusText)
      }

    } catch (error) {
      console.error('Failed to load configuration:', error)
      // Set empty array - no fallback models needed since backend handles this
      setModels([])
      console.log('No models available due to API error')
    }
  }

  const handleModelSelection = async () => {
    if (!selectedTextModel || !selectedVisionModel || !selectedEmbeddingModel) {
      setMessage('Please select all required models')
      return
    }

    setIsLoading(true)
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      const response = await fetch(`${baseUrl}/api/config/models/select`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          text_model: selectedTextModel,
          vision_model: selectedVisionModel,
          embedding_model: selectedEmbeddingModel,
        }),
      })

      const result = await response.json()

      if (response.ok) {
        setMessage('✅ AI models updated successfully!')
        setCurrentConfig((prev: any) => ({
          ...prev,
          models: {
            text_model: selectedTextModel,
            vision_model: selectedVisionModel,
            embedding_model: selectedEmbeddingModel,
            updated_at: new Date().toISOString()
          }
        }))
      } else {
        setMessage(`❌ ${result.detail || 'Failed to update models'}`)
      }
    } catch (error) {
      setMessage('❌ Failed to update models')
    }
    setIsLoading(false)
  }

  const handleApiKeyUpdate = async () => {
    // Check if at least one API key is provided
    const hasGoogleKey = googleApiKey.trim()
    const hasOpenRouterKey = openRouterApiKey.trim()
    const hasOpenAIKey = openAIApiKey.trim()
    const hasAnthropicKey = anthropicApiKey.trim()

    if (!hasGoogleKey && !hasOpenRouterKey && !hasOpenAIKey && !hasAnthropicKey) {
      setMessage('❌ Please enter at least one API key')
      return
    }

    setIsLoading(true)
    try {
      const formData = new FormData()

      if (hasGoogleKey) formData.append('google_ai_api_key', googleApiKey.trim())
      if (hasOpenRouterKey) formData.append('openrouter_api_key', openRouterApiKey.trim())
      if (hasOpenAIKey) formData.append('openai_api_key', openAIApiKey.trim())
      if (hasAnthropicKey) formData.append('anthropic_api_key', anthropicApiKey.trim())

      console.log('Sending API key update request...')

      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      const response = await fetch(`${baseUrl}/api/config/api-keys`, {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()
      console.log('API key update response:', response.status, result)

      if (response.ok) {
        setMessage('✅ API keys updated successfully! Please restart the server.')
        // Clear form
        setGoogleApiKey('')
        setOpenRouterApiKey('')
        setOpenAIApiKey('')
        setAnthropicApiKey('')
        // Reload configuration
        await loadConfiguration()
      } else {
        setMessage(`❌ ${result.detail || 'Failed to update API keys'}`)
      }
    } catch (error) {
      console.error('API key update error:', error)
      setMessage('❌ Failed to update API keys')
    }
    setIsLoading(false)
  }

  const getModelsByType = (type: string) => {
    const filtered = models.filter(model => model.model_type === type)
    console.log(`Models for type ${type}:`, filtered)
    return filtered
  }

  const hasModels = models.length > 0

  const getConfiguredKeys = () => {
    return apiKeys.filter(key => key.configured)
  }

  const getMissingKeys = () => {
    return apiKeys.filter(key => key.required && !key.configured)
  }

  return (
    <div className="ai-config-dashboard p-6 max-w-6xl mx-auto space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">AI Configuration Dashboard</h1>
        <p className="text-muted-foreground">Configure AI models and API keys for document processing</p>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">API Keys Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Badge variant={getConfiguredKeys().length > 0 ? "default" : "destructive"}>
                {getConfiguredKeys().length}/{apiKeys.length} Configured
              </Badge>
              {getMissingKeys().length > 0 && (
                <Badge variant="destructive">
                  {getMissingKeys().length} Missing
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Current Models</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              {currentConfig.models?.text_model && (
                <div>Text: {currentConfig.models.text_model}</div>
              )}
              {currentConfig.models?.vision_model && (
                <div>Vision: {currentConfig.models.vision_model}</div>
              )}
              {currentConfig.models?.embedding_model && (
                <div>Embedding: {currentConfig.models.embedding_model}</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Last Updated</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              {currentConfig.models?.updated_at
                ? new Date(currentConfig.models.updated_at).toLocaleString()
                : 'Never'
              }
            </div>
          </CardContent>
        </Card>
      </div>

      {/* API Keys Configuration */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>API Keys Configuration</CardTitle>
          <CardDescription>
            Configure API keys for AI service providers. Securely stored in .env file.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Status */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Current Status</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {apiKeys.map(key => (
                <div key={key.key_name} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{key.display_name}</div>
                    <div className="text-sm text-muted-foreground">{key.description}</div>
                  </div>
                  <Badge variant={key.configured ? "default" : "destructive"}>
                    {key.configured ? '✅ Configured' : '❌ Missing'}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="shrink-0 bg-border h-px w-full" />

          {/* API Key Input Form */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Update API Keys</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="google-key">Google AI API Key</Label>
                <Input
                  id="google-key"
                  type="password"
                  placeholder="Enter Google AI API key"
                  value={googleApiKey}
                  onChange={(e) => setGoogleApiKey(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Get from Google AI Studio (ai.google.dev)
                </p>
              </div>

              <div>
                <Label htmlFor="openrouter-key">OpenRouter API Key</Label>
                <Input
                  id="openrouter-key"
                  type="password"
                  placeholder="Enter OpenRouter API key"
                  value={openRouterApiKey}
                  onChange={(e) => setOpenRouterApiKey(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Get from openrouter.ai (for OpenAI, Anthropic access)
                </p>
              </div>

              <div>
                <Label htmlFor="openai-key">OpenAI API Key</Label>
                <Input
                  id="openai-key"
                  type="password"
                  placeholder="Enter OpenAI API key"
                  value={openAIApiKey}
                  onChange={(e) => setOpenAIApiKey(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Get from platform.openai.com
                </p>
              </div>

              <div>
                <Label htmlFor="anthropic-key">Anthropic API Key</Label>
                <Input
                  id="anthropic-key"
                  type="password"
                  placeholder="Enter Anthropic API key"
                  value={anthropicApiKey}
                  onChange={(e) => setAnthropicApiKey(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Get from console.anthropic.com
                </p>
              </div>
            </div>

            <Button
              onClick={handleApiKeyUpdate}
              disabled={isLoading}
              className="mt-4"
            >
              {isLoading ? 'Updating...' : 'Update API Keys'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Model Selection */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>AI Model Selection</CardTitle>
          <CardDescription>
            Choose which AI models to use for document processing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Selection */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Current Selection</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 border rounded-lg">
                <div className="font-medium">Text Model</div>
                <div className="text-sm text-muted-foreground">
                  {currentConfig.models?.text_model ? (
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="text-xs">
                        {models.find(m => m.model_name === currentConfig.models.text_model)?.provider || 'Unknown'}
                      </Badge>
                      <span>{currentConfig.models.text_model}</span>
                    </div>
                  ) : (
                    'Not selected'
                  )}
                </div>
              </div>
              <div className="p-3 border rounded-lg">
                <div className="font-medium">Vision Model</div>
                <div className="text-sm text-muted-foreground">
                  {currentConfig.models?.vision_model ? (
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="text-xs">
                        {models.find(m => m.model_name === currentConfig.models.vision_model)?.provider || 'Unknown'}
                      </Badge>
                      <span>{currentConfig.models.vision_model}</span>
                    </div>
                  ) : (
                    'Not selected'
                  )}
                </div>
              </div>
              <div className="p-3 border rounded-lg">
                <div className="font-medium">Embedding Model</div>
                <div className="text-sm text-muted-foreground">
                  {currentConfig.models?.embedding_model ? (
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="text-xs">
                        {models.find(m => m.model_name === currentConfig.models.embedding_model)?.provider || 'Unknown'}
                      </Badge>
                      <span>{currentConfig.models.embedding_model}</span>
                    </div>
                  ) : (
                    'Not selected'
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="shrink-0 bg-border h-px w-full" />

          {/* Model Selection Form */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Select New Models</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="text-model">Text Generation Model</Label>
                <Select value={selectedTextModel} onValueChange={setSelectedTextModel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select text model" />
                  </SelectTrigger>
                  <SelectContent>
                    {hasModels && getModelsByType('text').length > 0 ? (
                      getModelsByType('text').map(model => (
                        <SelectItem key={model.model_name} value={model.model_name}>
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline" className="text-xs">
                                {model.provider}
                              </Badge>
                              <span>{model.display_name}</span>
                            </div>
                            {model.recommended && (
                              <Badge variant="secondary" className="text-xs">Recommended</Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="" disabled>
                        {hasModels ? 'No text models available' : 'Loading models from API providers...'}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Used for document analysis and fact extraction
                </p>
              </div>

              <div>
                <Label htmlFor="vision-model">Vision Model</Label>
                <Select value={selectedVisionModel} onValueChange={setSelectedVisionModel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vision model" />
                  </SelectTrigger>
                  <SelectContent>
                    {hasModels && getModelsByType('vision').length > 0 ? (
                      getModelsByType('vision').map(model => (
                        <SelectItem key={model.model_name} value={model.model_name}>
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline" className="text-xs">
                                {model.provider}
                              </Badge>
                              <span>{model.display_name}</span>
                            </div>
                            {model.recommended && (
                              <Badge variant="secondary" className="text-xs">Recommended</Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="" disabled>
                        {hasModels ? 'No vision models available' : 'Loading models from API providers...'}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Used for image document processing
                </p>
              </div>

              <div>
                <Label htmlFor="embedding-model">Embedding Model</Label>
                <Select value={selectedEmbeddingModel} onValueChange={setSelectedEmbeddingModel}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select embedding model" />
                  </SelectTrigger>
                  <SelectContent>
                    {hasModels && getModelsByType('embedding').length > 0 ? (
                      getModelsByType('embedding').map(model => (
                        <SelectItem key={model.model_name} value={model.model_name}>
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline" className="text-xs">
                                {model.provider}
                              </Badge>
                              <span>{model.display_name}</span>
                            </div>
                            {model.recommended && (
                              <Badge variant="secondary" className="text-xs">Recommended</Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="" disabled>
                        {hasModels ? 'No embedding models available' : 'Loading models from API providers...'}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Used for semantic search and similarity
                </p>
              </div>
            </div>

            <Button
              onClick={handleModelSelection}
              disabled={isLoading || !hasModels}
              className="mt-4"
            >
              {isLoading ? 'Updating...' : !hasModels ? 'Loading models...' : 'Update Model Selection'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Providers Information */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>AI Providers</CardTitle>
          <CardDescription>
            Information about available AI service providers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {providers.map(provider => (
              <div key={provider.id} className="border rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <h3 className="font-semibold">{provider.name}</h3>
                  {provider.recommended && (
                    <Badge variant="secondary">Recommended</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mb-3">{provider.description}</p>

                <div className="space-y-2">
                  <div>
                    <span className="text-sm font-medium">Text Models: </span>
                    <span className="text-sm text-muted-foreground">
                      {provider.models.text.join(', ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium">Vision Models: </span>
                    <span className="text-sm text-muted-foreground">
                      {provider.models.vision.join(', ') || 'None'}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm font-medium">Embedding Models: </span>
                    <span className="text-sm text-muted-foreground">
                      {provider.models.embedding.join(', ') || 'None'}
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs text-muted-foreground">
                    Setup: {provider.setup_guide}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Status Messages */}
      {message && (
        <div className={`p-4 rounded-lg mb-6 ${
          message.includes('✅')
            ? 'bg-green-50 text-green-800 border border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800'
            : 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800'
        }`}>
          {message}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={loadConfiguration}>
          Refresh Configuration
        </Button>

        <div className="space-x-3">
          <Button variant="outline" onClick={() => window.open('/api/docs', '_blank')}>
            View API Documentation
          </Button>
          <Button
            onClick={() => {
              const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
              fetch(`${baseUrl}/api/config/test-models`, { method: 'POST' })
            }}
            disabled={getConfiguredKeys().length === 0}
          >
            Test AI Models
          </Button>
        </div>
      </div>
    </div>
  )
}