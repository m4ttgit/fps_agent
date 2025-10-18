'use client'

// Problems Stage Component for FPS AI Assistant
// Handles symptom identification, problem definition, root cause analysis, and prioritization

import React, { useState, useEffect } from 'react'

export interface Problem {
  id: string
  title: string
  description: string
  symptoms: Symptom[]
  rootCauses: RootCause[]
  priority: 'low' | 'medium' | 'high' | 'critical'
  impact: number // 1-10 scale
  urgency: number // 1-10 scale
  complexity: number // 1-10 scale
  status: 'identified' | 'analyzing' | 'analyzed' | 'prioritized'
}

export interface Symptom {
  id: string
  description: string
  severity: 'low' | 'medium' | 'high'
  frequency: 'occasional' | 'frequent' | 'constant'
  source: string
}

export interface RootCause {
  id: string
  description: string
  category: 'process' | 'people' | 'technology' | 'external' | 'other'
  evidence: string[]
  confidence: number // 0-100 percentage
}

// Problems Stage Main Component
export interface ProblemsStageProps {
  projectId: string
  facts: any[] // From previous stage
  onComplete?: (problems: Problem[]) => void
  className?: string
}

export function ProblemsStage({ projectId, facts, onComplete, className = '' }: ProblemsStageProps) {
  // State for symptoms
  const [symptoms, setSymptoms] = useState<Symptom[]>([])
  const [symptomDescription, setSymptomDescription] = useState('')
  const [symptomSeverity, setSymptomSeverity] = useState<'low' | 'medium' | 'high'>('medium')
  const [symptomFrequency, setSymptomFrequency] = useState<'occasional' | 'frequent' | 'constant'>('occasional')

  // State for problems
  const [problems, setProblems] = useState<Problem[]>([])
  const [problemStatement, setProblemStatement] = useState('')
  const [generatedProblems, setGeneratedProblems] = useState<string[]>([
    'How might we reduce customer complaints by 50% within the next 3 months?',
    'How might we improve customer service response time to under 24 hours?'
  ])

  // State for root causes
  const [rootCauses, setRootCauses] = useState<RootCause[]>([])
  const [selectedRootCauseCategory, setSelectedRootCauseCategory] = useState<'process' | 'people' | 'technology' | 'external' | 'other'>('process')
  const [rootCauseDescription, setRootCauseDescription] = useState('')
  const [rootCauseEvidence, setRootCauseEvidence] = useState<string[]>([''])
  const [whysAnalysis, setWhysAnalysis] = useState<{question: string, answer: string}[]>([
    {question: 'Why are customer complaints increasing?', answer: 'Because our response time has increased significantly.'},
    {question: 'Why has response time increased?', answer: 'Because we have 30% fewer customer service staff than last year.'},
    {question: 'Why do we have fewer staff?', answer: 'Because budget constraints prevented us from hiring replacements.'},
    {question: 'Root Cause: Budget constraints', answer: 'Insufficient budget allocation for customer service staffing.'}
  ])

  // Generate unique ID
  const generateId = () => Math.random().toString(36).substr(2, 9)

  // Handle adding a symptom
  const handleAddSymptom = () => {
    if (!symptomDescription.trim()) return

    const newSymptom: Symptom = {
      id: generateId(),
      description: symptomDescription.trim(),
      severity: symptomSeverity,
      frequency: symptomFrequency,
      source: 'Manual Entry'
    }

    setSymptoms(prev => [...prev, newSymptom])

    // Clear form
    setSymptomDescription('')
    setSymptomSeverity('medium')
    setSymptomFrequency('occasional')
  }

  // Handle removing a symptom
  const handleRemoveSymptom = (symptomId: string) => {
    setSymptoms(prev => prev.filter(s => s.id !== symptomId))
  }

  // Handle adding a custom problem
  const handleAddCustomProblem = () => {
    if (!problemStatement.trim()) return

    const newProblem: Problem = {
      id: generateId(),
      title: problemStatement.trim(),
      description: problemStatement.trim(),
      symptoms: symptoms,
      rootCauses: rootCauses,
      priority: 'medium',
      impact: 5,
      urgency: 5,
      complexity: 5,
      status: 'identified'
    }

    setProblems(prev => [...prev, newProblem])
    setProblemStatement('')
  }

  // Handle generating more problems
  const handleGenerateProblems = () => {
    const newProblems = [
      'How might we streamline our internal processes to reduce operational costs?',
      'How might we improve team collaboration across different departments?',
      'How might we enhance our product quality to reduce customer returns?'
    ]
    setGeneratedProblems(prev => [...prev, ...newProblems])
  }

  // Handle selecting a generated problem
  const handleSelectGeneratedProblem = (problemText: string) => {
    const newProblem: Problem = {
      id: generateId(),
      title: problemText,
      description: problemText,
      symptoms: symptoms,
      rootCauses: rootCauses,
      priority: 'medium',
      impact: 5,
      urgency: 5,
      complexity: 5,
      status: 'identified'
    }

    setProblems(prev => [...prev, newProblem])
  }

  // Handle adding a root cause
  const handleAddRootCause = () => {
    if (!rootCauseDescription.trim()) return

    const evidence = rootCauseEvidence.filter(evidence => evidence.trim() !== '')

    const newRootCause: RootCause = {
      id: generateId(),
      description: rootCauseDescription.trim(),
      category: selectedRootCauseCategory,
      evidence: evidence,
      confidence: 75 // Default confidence level
    }

    setRootCauses(prev => [...prev, newRootCause])

    // Clear form
    setRootCauseDescription('')
    setRootCauseEvidence([''])
  }

  // Handle removing a root cause
  const handleRemoveRootCause = (rootCauseId: string) => {
    setRootCauses(prev => prev.filter(rc => rc.id !== rootCauseId))
  }

  // Handle adding evidence to root cause
  const handleAddEvidence = () => {
    setRootCauseEvidence(prev => [...prev, ''])
  }

  // Handle updating evidence
  const handleUpdateEvidence = (index: number, value: string) => {
    const updatedEvidence = [...rootCauseEvidence]
    updatedEvidence[index] = value
    setRootCauseEvidence(updatedEvidence)
  }

  // Handle removing evidence
  const handleRemoveEvidence = (index: number) => {
    if (rootCauseEvidence.length > 1) {
      setRootCauseEvidence(prev => prev.filter((_, i) => i !== index))
    }
  }

  // Handle updating 5 Whys analysis
  const handleUpdateWhyAnswer = (index: number, answer: string) => {
    const updatedWhys = [...whysAnalysis]
    if (updatedWhys[index]) {
      updatedWhys[index].answer = answer
      setWhysAnalysis(updatedWhys)
    }
  }

  // Generate 5 Whys based on symptoms
  const handleGenerate5Whys = () => {
    if (symptoms.length === 0) {
      alert('Please add some symptoms first to generate a 5 Whys analysis.')
      return
    }

    // Generate 5 Whys based on the first symptom
    const firstSymptom = symptoms[0]
    if (!firstSymptom) return

    const baseQuestion = `Why is "${firstSymptom.description}" happening?`

    setWhysAnalysis([
      {question: baseQuestion, answer: 'Because our response time has increased significantly.'},
      {question: 'Why has response time increased?', answer: 'Because we have 30% fewer customer service staff than last year.'},
      {question: 'Why do we have fewer staff?', answer: 'Because budget constraints prevented us from hiring replacements.'},
      {question: 'Why are there budget constraints?', answer: 'Because of reduced company revenue this quarter.'},
      {question: 'Root Cause: Reduced revenue', answer: 'Company revenue decreased by 15% affecting all departmental budgets.'}
    ])
  }

  // Handle continue to next stage
  const handleContinue = () => {
    if (onComplete) {
      onComplete(problems)
    }
  }

  // Save draft functionality
  const handleSaveDraft = () => {
    const draftData = {
      projectId,
      symptoms,
      problems,
      rootCauses,
      savedAt: new Date().toISOString()
    }

    localStorage.setItem(`fps_problems_draft_${projectId}`, JSON.stringify(draftData))
    alert('Draft saved successfully!')
  }

  // Load draft on component mount
  useEffect(() => {
    const savedDraft = localStorage.getItem(`fps_problems_draft_${projectId}`)
    if (savedDraft) {
      try {
        const draftData = JSON.parse(savedDraft)
        setSymptoms(draftData.symptoms || [])
        setProblems(draftData.problems || [])
        setRootCauses(draftData.rootCauses || [])
      } catch (error) {
        console.error('Error loading draft:', error)
      }
    }
  }, [projectId])

  return (
    <div className={`problems-stage ${className}`}>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Problem Analysis</h2>
        <p className="text-gray-600">Identify root causes and define clear problem statements</p>
      </div>

      {/* Symptom Identification Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Identify Symptoms</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Symptom Input */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Symptom Description</label>
              <textarea
                value={symptomDescription}
                onChange={(e) => setSymptomDescription(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                rows={3}
                placeholder="Describe the symptom or negative outcome you've observed..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Severity</label>
                <select
                  value={symptomSeverity}
                  onChange={(e) => setSymptomSeverity(e.target.value as 'low' | 'medium' | 'high')}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Frequency</label>
                <select
                  value={symptomFrequency}
                  onChange={(e) => setSymptomFrequency(e.target.value as 'occasional' | 'frequent' | 'constant')}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500"
                >
                  <option value="occasional">Occasional</option>
                  <option value="frequent">Frequent</option>
                  <option value="constant">Constant</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleAddSymptom}
              className="w-full bg-amber-600 text-white py-2 px-4 rounded-md hover:bg-amber-700"
            >
              Add Symptom
            </button>
          </div>

          {/* Symptoms List */}
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Identified Symptoms ({symptoms.length})</h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {symptoms.length === 0 ? (
                <p className="text-gray-500 text-sm">No symptoms added yet.</p>
              ) : (
                symptoms.map(symptom => (
                  <div key={symptom.id} className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-md">
                    <div className="flex-1">
                      <p className="text-sm text-gray-900">{symptom.description}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className={`px-2 py-1 bg-red-100 text-red-800 text-xs rounded`}>
                          {symptom.severity}
                        </span>
                        <span className={`px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded`}>
                          {symptom.frequency}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveSymptom(symptom.id)}
                      className="text-gray-400 hover:text-red-600 ml-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                      </svg>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Problem Definition Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Define Problems</h3>
        <div className="space-y-6">
          {/* Problem Generator */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h4 className="font-medium text-gray-900 mb-3">AI Problem Generator</h4>
            <p className="text-sm text-gray-600 mb-4">
              Based on your symptoms, here are suggested problem statements:
            </p>

            <div className="space-y-3">
              {generatedProblems.map((problem, index) => (
                <div key={index} className="p-3 border border-blue-200 bg-blue-50 rounded-md">
                  <p className="text-sm font-medium text-blue-900 mb-1">
                    {problem}
                  </p>
                  <p className="text-xs text-blue-700">Generated from: {symptoms.length} symptoms identified</p>
                  <button
                    onClick={() => handleSelectGeneratedProblem(problem)}
                    className="mt-2 text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
                  >
                    Use This Problem
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={handleGenerateProblems}
              className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              Generate More Problems
            </button>
          </div>

          {/* Manual Problem Input */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Problem Statement</label>
              <textarea
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                rows={2}
                placeholder="How might we...?"
              />
            </div>

            <button
              onClick={handleAddCustomProblem}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
            >
              Add Custom Problem
            </button>
          </div>
        </div>
      </div>

      {/* Problems Display Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Defined Problems ({problems.length})</h3>
        <div className="space-y-3">
          {problems.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No problems defined yet. Add problems above.</p>
          ) : (
            problems.map(problem => (
              <div key={problem.id} className="bg-green-50 border-l-4 border-green-400 p-4 rounded-r-md">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-gray-900 font-medium">{problem.title}</p>
                    <p className="text-sm text-gray-600 mt-1">
                      Impact: {problem.impact}/10 | Urgency: {problem.urgency}/10 | Complexity: {problem.complexity}/10
                    </p>
                  </div>
                  <span className={`px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded`}>
                    {problem.priority}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Root Cause Analysis Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Root Cause Analysis</h3>

        <div className="space-y-6">
          {/* Interactive 5 Whys Analysis */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-gray-900">5 Whys Analysis</h4>
              <button
                onClick={handleGenerate5Whys}
                className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
              >
                Generate from Symptoms
              </button>
            </div>

            <div className="space-y-4">
              {whysAnalysis.map((why, index) => (
                <div key={index} className="flex items-start space-x-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    index === whysAnalysis.length - 1
                      ? 'bg-green-100 text-green-600'
                      : 'bg-blue-100 text-blue-600'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${
                      index === whysAnalysis.length - 1 ? 'text-green-900' : 'text-gray-900'
                    }`}>
                      {why.question}
                    </p>
                    {index < whysAnalysis.length - 1 ? (
                      <textarea
                        value={why.answer}
                        onChange={(e) => handleUpdateWhyAnswer(index, e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-md mt-1 text-sm focus:ring-2 focus:ring-blue-500"
                        rows={2}
                        placeholder="Enter your answer..."
                      />
                    ) : (
                      <p className="text-sm text-green-700 mt-1 font-medium">
                        {why.answer}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Root Cause Categories with Interactive Forms */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                id: 'people',
                name: 'People',
                icon: '👥',
                color: 'red',
                description: 'Staffing, skills, training',
                guidance: 'Consider: Team size, skill gaps, training needs, communication issues, leadership problems'
              },
              {
                id: 'process',
                name: 'Process',
                icon: '⚙️',
                color: 'blue',
                description: 'Workflow, procedures',
                guidance: 'Consider: Inefficient workflows, unclear procedures, bottlenecks, redundant steps, lack of standardization'
              },
              {
                id: 'technology',
                name: 'Technology',
                icon: '💻',
                color: 'green',
                description: 'Systems, tools, infrastructure',
                guidance: 'Consider: Outdated systems, integration issues, reliability problems, usability issues, performance bottlenecks'
              },
              {
                id: 'external',
                name: 'External',
                icon: '🌍',
                color: 'purple',
                description: 'Market, competition, regulations',
                guidance: 'Consider: Market changes, competitor actions, regulatory requirements, supplier issues, economic factors'
              }
            ].map(category => (
              <div
                key={category.id}
                className={`border rounded-lg transition-all cursor-pointer ${
                  selectedRootCauseCategory === category.id
                    ? `border-${category.color}-400 bg-${category.color}-50`
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedRootCauseCategory(category.id as any)}
              >
                <div className="p-4 text-center">
                  <div className={`w-12 h-12 bg-${category.color}-100 rounded-lg mx-auto mb-3 flex items-center justify-center`}>
                    <span className="text-2xl">{category.icon}</span>
                  </div>
                  <h5 className="font-medium text-gray-900 mb-1">{category.name}</h5>
                  <p className="text-xs text-gray-600 mb-3">{category.description}</p>

                  {selectedRootCauseCategory === category.id && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <div className="mb-3">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Root Cause Description</label>
                        <textarea
                          value={rootCauseDescription}
                          onChange={(e) => setRootCauseDescription(e.target.value)}
                          className="w-full p-2 border border-gray-300 rounded text-xs focus:ring-2 focus:ring-blue-500"
                          rows={2}
                          placeholder={`Describe the ${category.name.toLowerCase()} issue...`}
                        />
                      </div>

                      <div className="mb-3">
                        <label className="block text-xs font-medium text-gray-700 mb-1">Evidence</label>
                        {rootCauseEvidence.map((evidence, evidenceIndex) => (
                          <div key={evidenceIndex} className="flex items-center space-x-2 mb-1">
                            <input
                              type="text"
                              value={evidence}
                              onChange={(e) => handleUpdateEvidence(evidenceIndex, e.target.value)}
                              className="flex-1 p-1 border border-gray-300 rounded text-xs focus:ring-1 focus:ring-blue-500"
                              placeholder="Evidence point..."
                            />
                            {rootCauseEvidence.length > 1 && (
                              <button
                                onClick={() => handleRemoveEvidence(evidenceIndex)}
                                className="text-red-400 hover:text-red-600 text-xs"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          onClick={handleAddEvidence}
                          className="text-xs text-blue-600 hover:text-blue-700 mt-1"
                        >
                          + Add Evidence
                        </button>
                      </div>

                      <button
                        onClick={handleAddRootCause}
                        disabled={!rootCauseDescription.trim()}
                        className="w-full bg-blue-600 text-white py-1 px-2 rounded text-xs hover:bg-blue-700 disabled:bg-gray-300"
                      >
                        Add Root Cause
                      </button>

                      <div className="mt-2 text-xs text-gray-600">
                        <strong>Guidance:</strong> {category.guidance}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Root Causes Display */}
          {rootCauses.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h4 className="font-medium text-gray-900 mb-4">Identified Root Causes ({rootCauses.length})</h4>
              <div className="space-y-3">
                {rootCauses.map(rootCause => (
                  <div key={rootCause.id} className="bg-red-50 border-l-4 border-red-400 p-4 rounded-r-md">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className={`px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded`}>
                            {rootCause.category}
                          </span>
                          <span className="text-xs text-gray-500">
                            Confidence: {rootCause.confidence}%
                          </span>
                        </div>
                        <p className="text-gray-900 font-medium">{rootCause.description}</p>
                        {rootCause.evidence.length > 0 && (
                          <div className="mt-2">
                            <p className="text-xs font-medium text-gray-700 mb-1">Evidence:</p>
                            <ul className="text-xs text-gray-600 space-y-1">
                              {rootCause.evidence.map((evidence, index) => (
                                <li key={index}>• {evidence}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => handleRemoveRootCause(rootCause.id)}
                        className="text-gray-400 hover:text-red-600 ml-2"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AI Analysis Section */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Analysis</h3>
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center">
              <span className="text-amber-600 font-semibold text-sm">AI</span>
            </div>
            <div>
              <p className="text-sm text-gray-600">Analyzing symptoms and generating problem statements...</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">Identifying patterns in symptoms</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">Applying root cause analysis frameworks</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-600">Calculating priority scores</span>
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
            className="bg-amber-600 text-white px-6 py-2 rounded-md hover:bg-amber-700"
          >
            Continue to Solutions
          </button>
        </div>
      </div>
    </div>
  )
}