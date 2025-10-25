'use client'

// Facts Stage Component for FPS AI Assistant
// Handles document upload, fact input, categorization, and constraint identification

import React, { useState, useRef, useCallback } from 'react'

export interface Fact {
  id: string
  content: string
  category: FactCategory
  source: string
  verified: boolean
  confidence?: number
  metadata?: Record<string, any>
}

export interface FactCategory {
  id: string
  name: string
  description: string
  color: string
}

export interface DocumentUpload {
  id: string
  filename: string
  fileType: string
  fileSize: number
  uploadDate: string
  status: 'uploading' | 'processing' | 'completed' | 'failed'
  extractedFacts?: Fact[]
  error?: string
}

export interface Constraint {
  id: string
  type: 'budget' | 'time' | 'resource' | 'technical' | 'legal' | 'other'
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  impact: string
}

// Facts Stage Main Component
export interface FactsStageProps {
  projectId: string
  onComplete?: (facts: Fact[], constraints: Constraint[]) => void
  className?: string
}

const FACT_CATEGORIES = [
  { id: 'financial', name: 'Financial', color: 'blue' },
  { id: 'operational', name: 'Operational', color: 'green' },
  { id: 'market', name: 'Market', color: 'purple' },
  { id: 'personnel', name: 'Personnel', color: 'orange' },
  { id: 'technical', name: 'Technical', color: 'red' },
  { id: 'other', name: 'Other', color: 'gray' }
]

const CONSTRAINT_TYPES = [
  { id: 'budget', name: 'Budget' },
  { id: 'time', name: 'Time' },
  { id: 'resource', name: 'Resource' },
  { id: 'technical', name: 'Technical' },
  { id: 'legal', name: 'Legal/Regulatory' },
  { id: 'other', name: 'Other' }
]

export function FactsStage({ projectId, onComplete, className = '' }: FactsStageProps) {
  // State for facts
  const [facts, setFacts] = useState<Fact[]>([])
  const [constraints, setConstraints] = useState<Constraint[]>([])

  // State for form inputs
  const [factContent, setFactContent] = useState('')
  const [factCategory, setFactCategory] = useState('financial')
  const [factSource, setFactSource] = useState('')

  // State for constraint form
  const [constraintType, setConstraintType] = useState('budget')
  const [constraintDescription, setConstraintDescription] = useState('')
  const [constraintSeverity, setConstraintSeverity] = useState('medium')

  // State for file upload
  const [documents, setDocuments] = useState<DocumentUpload[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Generate unique ID
  const generateId = () => Math.random().toString(36).substr(2, 9)

  // Handle adding a new fact
  const handleAddFact = () => {
    if (!factContent.trim()) return

    const selectedCategory = FACT_CATEGORIES.find(cat => cat.id === factCategory)
    if (!selectedCategory) return

    const newFact: Fact = {
      id: generateId(),
      content: factContent.trim(),
      category: {
        id: selectedCategory.id,
        name: selectedCategory.name,
        description: '',
        color: selectedCategory.color
      },
      source: factSource.trim() || 'Manual Entry',
      verified: false,
      confidence: 0.8
    }

    setFacts(prev => [...prev, newFact])

    // Clear form
    setFactContent('')
    setFactSource('')
  }

  // Handle removing a fact
  const handleRemoveFact = (factId: string) => {
    setFacts(prev => prev.filter(fact => fact.id !== factId))
  }

  // Handle adding a constraint
  const handleAddConstraint = () => {
    if (!constraintDescription.trim()) return

    const newConstraint: Constraint = {
      id: generateId(),
      type: constraintType as Constraint['type'],
      description: constraintDescription.trim(),
      severity: constraintSeverity as Constraint['severity'],
      impact: ''
    }

    setConstraints(prev => [...prev, newConstraint])

    // Clear form
    setConstraintDescription('')
  }

  // Handle removing a constraint
  const handleRemoveConstraint = (constraintId: string) => {
    setConstraints(prev => prev.filter(con => con.id !== constraintId))
  }

  // Handle removing a document
  const handleRemoveDocument = (documentId: string) => {
    const documentToRemove = documents.find(doc => doc.id === documentId)
    if (!documentToRemove) return

    // Remove the document
    setDocuments(prev => prev.filter(doc => doc.id !== documentId))

    // Remove any facts that were extracted from this document
    if (documentToRemove.extractedFacts) {
      const extractedFactIds = documentToRemove.extractedFacts.map(fact => fact.id)
      setFacts(prev => prev.filter(fact => !extractedFactIds.includes(fact.id)))
    }
  }

  // Handle continue to next stage
  const handleContinue = () => {
    if (onComplete) {
      onComplete(facts, constraints)
    }
  }

  // File upload handlers
  const processFiles = useCallback(async (files: FileList) => {
    const newDocuments: DocumentUpload[] = Array.from(files).map((file, index) => ({
      id: `doc_${Date.now()}_${index}`,
      filename: file.name,
      fileType: file.type,
      fileSize: file.size,
      uploadDate: new Date().toISOString(),
      status: 'uploading' as const
    }))

    setDocuments(prev => [...prev, ...newDocuments])

    // Process each file with real API
    for (let i = 0; i < newDocuments.length; i++) {
      const doc = newDocuments[i]
      const file = files[i]
      if (file && doc) {
        try {
          await uploadDocumentToAPI(doc, file)
        } catch (error: any) {
          console.error(`Failed to upload ${doc.filename}:`, error)
          setDocuments(prev => prev.map(d =>
            d.id === doc.id
              ? { ...d, status: 'failed' as const, error: error?.message || 'Upload failed' }
              : d
          ))
        }
      }
    }
  }, [])

  // Upload document to backend API
  const uploadDocumentToAPI = async (document: DocumentUpload, file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('projectId', projectId)

    try {
      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`)
      }

      const result = await response.json()

      // Update document with real ID from backend
      setDocuments(prev => prev.map(d =>
        d.id === document.id
          ? {
              ...d,
              id: result.document_id,
              status: 'processing' as const
            }
          : d
      ))

      // Start polling for status updates
      pollDocumentStatus(result.document_id)

    } catch (error) {
      throw error
    }
  }

  // Poll for document processing status
  const pollDocumentStatus = useCallback(async (documentId: string) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`/api/documents/${documentId}/status`)
        if (!response.ok) {
          throw new Error(`Status check failed: ${response.statusText}`)
        }

        const status = await response.json()

        setDocuments(prev => prev.map(d =>
          d.id === documentId
            ? {
                ...d,
                status: status.status as DocumentUpload['status'],
                error: status.error
              }
            : d
        ))

        // If processing completed, load extracted facts
        if (status.status === 'completed') {
          clearInterval(pollInterval)
          await loadExtractedFacts(documentId)
        } else if (status.status === 'failed') {
          clearInterval(pollInterval)
        }

      } catch (error) {
        console.error(`Status poll failed for ${documentId}:`, error)
        clearInterval(pollInterval)
      }
    }, 2000) // Poll every 2 seconds

    // Clear interval after 5 minutes to prevent infinite polling
    setTimeout(() => clearInterval(pollInterval), 300000)
  }, [])

  // Load extracted facts from backend
  const loadExtractedFacts = async (documentId: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}`)
      if (!response.ok) {
        throw new Error(`Failed to load facts: ${response.statusText}`)
      }

      const documentData = await response.json()

      // Convert backend facts to frontend format
      if (documentData.facts && documentData.facts.length > 0) {
        const extractedFacts: Fact[] = documentData.facts.map((fact: any) => ({
          id: fact.id,
          content: fact.content,
          category: {
            id: fact.category,
            name: fact.category.charAt(0).toUpperCase() + fact.category.slice(1),
            description: '',
            color: getCategoryColor(fact.category)
          },
          source: documentData.filename,
          verified: fact.verified !== 'unverified',
          confidence: fact.confidence_score,
          metadata: fact.metadata
        }))

        setFacts(prev => [...prev, ...extractedFacts])
      }

    } catch (error) {
      console.error(`Failed to load facts for ${documentId}:`, error)
    }
  }

  // Get category color based on category name
  const getCategoryColor = (category: string): string => {
    const colorMap: Record<string, string> = {
      'financial': 'blue',
      'operational': 'green',
      'market': 'purple',
      'personnel': 'orange',
      'technical': 'red',
      'other': 'gray'
    }
    return colorMap[category] || 'gray'
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files) {
      processFiles(files)
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)

    const files = e.dataTransfer.files
    if (files) {
      processFiles(files)
    }
  }, [processFiles])

  const handleChooseFiles = () => {
    fileInputRef.current?.click()
  }

  // Save draft functionality
  const handleSaveDraft = () => {
    const draftData = {
      projectId,
      facts,
      constraints,
      documents,
      savedAt: new Date().toISOString()
    }

    // Save to localStorage for now (could be enhanced to save to backend)
    localStorage.setItem(`fps_draft_${projectId}`, JSON.stringify(draftData))

    // Show success feedback (you could replace this with a toast notification)
    alert('Draft saved successfully!')
  }

  // Load draft on component mount
  React.useEffect(() => {
    const savedDraft = localStorage.getItem(`fps_draft_${projectId}`)
    if (savedDraft) {
      try {
        const draftData = JSON.parse(savedDraft)
        setFacts(draftData.facts || [])
        setConstraints(draftData.constraints || [])
        setDocuments(draftData.documents || [])
      } catch (error) {
        console.error('Error loading draft:', error)
      }
    }
  }, [projectId])

  return (
    <div className={`facts-stage ${className}`}>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Facts Collection</h2>
        <p className="text-gray-600">Gather and structure information to understand your situation</p>
      </div>

      {/* Document Upload Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Document Upload</h3>

        {/* Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragOver
              ? 'border-blue-400 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="mb-4">
            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
              <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="mb-4">
            <p className="text-gray-600">
              {isDragOver ? 'Drop files here' : 'Drag and drop documents here, or click to select files'}
            </p>
            <p className="text-sm text-gray-500 mt-1">Supports PDF, Word, Excel, and image files</p>
          </div>
          <button
            type="button"
            onClick={handleChooseFiles}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Choose Files
          </button>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Uploaded Documents List */}
        {documents.length > 0 && (
          <div className="mt-6">
            <h4 className="text-md font-medium text-gray-900 mb-3">Uploaded Documents ({documents.length})</h4>
            <div className="space-y-3">
              {documents.map(doc => (
                <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3 flex-1">
                    <div className={`w-3 h-3 rounded-full ${
                      doc.status === 'completed' ? 'bg-green-400' :
                      doc.status === 'processing' ? 'bg-yellow-400 animate-pulse' :
                      doc.status === 'failed' ? 'bg-red-400' : 'bg-blue-400'
                    }`} />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">{doc.filename}</p>
                      <div className="flex items-center space-x-2">
                        <p className="text-xs text-gray-500">
                          {(doc.fileSize / 1024).toFixed(1)} KB • {doc.status}
                        </p>
                        {doc.status === 'completed' && (
                          <span className="text-xs text-green-600 font-medium">
                            • Facts extracted
                          </span>
                        )}
                        {doc.error && (
                          <span className="text-xs text-red-600 font-medium">
                            • Error: {doc.error}
                          </span>
                        )}
                      </div>
                      {/* Real-time processing progress */}
                      {doc.status === 'processing' && (
                        <div className="mt-2">
                          <div className="flex items-center space-x-2 text-xs text-gray-600 mb-1">
                            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                            <span>Processing document...</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-1.5">
                            <div className="bg-blue-600 h-1.5 rounded-full animate-pulse" style={{ width: '60%' }}></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleRemoveDocument(doc.id)}
                      className="text-gray-400 hover:text-red-600"
                      title="Remove document"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Manual Fact Input Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Facts Manually</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Fact Content</label>
            <textarea
              value={factContent}
              onChange={(e) => setFactContent(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Enter a factual statement or observation..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
              <select
                value={factCategory}
                onChange={(e) => setFactCategory(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              >
                {FACT_CATEGORIES.map(category => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Source</label>
              <input
                type="text"
                value={factSource}
                onChange={(e) => setFactSource(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Q4 Sales Report, Customer Interview"
              />
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={handleAddFact}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
            >
              Add Fact
            </button>
            <button
              onClick={() => {
                setFactContent('')
                setFactSource('')
              }}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-300"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Facts Display Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Collected Facts ({facts.length})</h3>
        <div className="space-y-3">
          {facts.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No facts added yet. Add your first fact above.</p>
          ) : (
            facts.map(fact => (
              <div key={fact.id} className="bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-md">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`px-2 py-1 bg-${fact.category.color}-100 text-${fact.category.color}-800 text-xs font-medium rounded`}>
                        {fact.category.name}
                      </span>
                      <span className="text-sm text-gray-500">Source: {fact.source}</span>
                    </div>
                    <p className="text-gray-900">{fact.content}</p>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => handleRemoveFact(fact.id)}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Constraints Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Constraints & Limitations</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Constraint Type</label>
            <select
              value={constraintType}
              onChange={(e) => setConstraintType(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            >
              {CONSTRAINT_TYPES.map(type => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
            <textarea
              value={constraintDescription}
              onChange={(e) => setConstraintDescription(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              rows={2}
              placeholder="Describe the constraint or limitation..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Severity</label>
            <select
              value={constraintSeverity}
              onChange={(e) => setConstraintSeverity(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <button
            onClick={handleAddConstraint}
            className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
          >
            Add Constraint
          </button>
        </div>

        {/* Constraints Display */}
        <div className="mt-6 space-y-3">
          {constraints.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No constraints added yet.</p>
          ) : (
            constraints.map(constraint => (
              <div key={constraint.id} className="bg-red-50 border-l-4 border-red-400 p-4 rounded-r-md">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded`}>
                        {constraint.type} - {constraint.severity}
                      </span>
                    </div>
                    <p className="text-gray-900">{constraint.description}</p>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => handleRemoveConstraint(constraint.id)}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* AI Analysis Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Analysis</h3>
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-semibold text-sm">AI</span>
            </div>
            <div>
              <p className="text-sm text-gray-600">Analyzing your facts and documents...</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">Extracting key entities and relationships</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">Identifying potential constraints</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">Categorizing information</span>
            </div>
          </div>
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
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
          >
            Continue to Problems
          </button>
        </div>
      </div>
    </div>
  )
}