'use client'

import { useParams, useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Download, FileText, Search, Lightbulb } from 'lucide-react'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

interface Fact {
  id: string
  content: string
  category: string
  source: string
  verified: boolean
  confidence_score: number
}

interface Problem {
  id: string
  title: string
  description: string
  symptoms: any[]
  rootCauses: any[]
  priority: string
  impact: number
  urgency: number
  complexity: number
  status: string
}

interface Solution {
  id: string
  title: string
  description: string
  category: string
  feasibility: any
  impact: any
  effort: any
  risks: any[]
  actionPlan: any[]
  status: string
}

interface ProposalData {
  facts: Fact[]
  problems: Problem[]
  solutions: Solution[]
  project_id: string
}

export default function ProposalPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string
  const contentRef = useRef<HTMLDivElement>(null)

  const [proposalData, setProposalData] = useState<ProposalData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchProposalData()
  }, [projectId])

  const fetchProposalData = async () => {
    try {
      setLoading(true)
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
      const url = `${baseUrl}/api/problems/proposal/${projectId}`;
      console.log("Fetching proposal data from:", url);
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error('Failed to fetch proposal data')
      }
      const data = await response.json()

      // Load problems from localStorage
      const problemsFromStorage = loadProblemsFromStorage()

      setProposalData({
        ...data,
        problems: problemsFromStorage
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const loadProblemsFromStorage = (): Problem[] => {
    try {
      const savedDraft = localStorage.getItem(`fps_problems_draft_${projectId}`)
      if (savedDraft) {
        const draftData = JSON.parse(savedDraft)
        return draftData.problems || []
      }
      return []
    } catch (error) {
      console.error('Error loading problems:', error)
      return []
    }
  }

  const handleExportPDF = async () => {
    if (!contentRef.current) return

    try {
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
      })

      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')

      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      const imgWidth = canvas.width
      const imgHeight = canvas.height
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight)
      const imgX = (pdfWidth - imgWidth * ratio) / 2
      const imgY = 0

      pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth * ratio, imgHeight * ratio)
      pdf.save(`proposal-${projectId}.pdf`)
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Failed to export PDF. Please try again.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading proposal data...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Error</CardTitle>
            <CardDescription>Failed to load proposal data</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={() => router.push(`/dashboard/project/${projectId}`)} className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Project
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!proposalData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>No Data</CardTitle>
            <CardDescription>No proposal data available</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push(`/dashboard/project/${projectId}`)} className="w-full">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Project
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" onClick={() => router.push(`/dashboard/project/${projectId}`)}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Project
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Implementation Proposal</h1>
                <p className="text-gray-600 mt-1">Comprehensive report based on FPS analysis</p>
              </div>
            </div>

            <Button onClick={handleExportPDF} className="bg-green-600 hover:bg-green-700">
              <Download className="w-4 h-4 mr-2" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Proposal Content */}
        <div ref={contentRef} className="space-y-8">
          {/* Executive Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>Executive Summary</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700">
                This proposal outlines the key findings from the Facts, Problems, and Solutions (FPS) analysis
                conducted for the project. The report includes identified facts, defined problems, and proposed
                solutions with implementation details.
              </p>
            </CardContent>
          </Card>

          {/* Facts Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5" />
                <span>Collected Facts ({proposalData.facts.length})</span>
              </CardTitle>
              <CardDescription>Key information and data points gathered during the analysis</CardDescription>
            </CardHeader>
            <CardContent>
              {proposalData.facts.length === 0 ? (
                <p className="text-gray-500">No facts collected yet.</p>
              ) : (
                <div className="space-y-4">
                  {proposalData.facts.map((fact) => (
                    <div key={fact.id} className="border-l-4 border-blue-400 pl-4">
                      <p className="text-gray-900">{fact.content}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <span className="text-sm text-gray-500">Category: {fact.category}</span>
                        <span className="text-sm text-gray-500">Source: {fact.source}</span>
                        <span className="text-sm text-gray-500">Confidence: {fact.confidence_score}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Problems Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Search className="w-5 h-5" />
                <span>Identified Problems ({proposalData.problems.length})</span>
              </CardTitle>
              <CardDescription>Key issues and challenges identified through analysis</CardDescription>
            </CardHeader>
            <CardContent>
              {proposalData.problems.length === 0 ? (
                <p className="text-gray-500">No problems identified yet.</p>
              ) : (
                <div className="space-y-4">
                  {proposalData.problems.map((problem) => (
                    <div key={problem.id} className="border-l-4 border-amber-400 pl-4">
                      <h4 className="font-medium text-gray-900">{problem.title}</h4>
                      <p className="text-gray-700 mt-1">{problem.description}</p>
                      <div className="flex items-center space-x-4 mt-2">
                        <span className="text-sm text-gray-500">Priority: {problem.priority}</span>
                        <span className="text-sm text-gray-500">Impact: {problem.impact}/10</span>
                        <span className="text-sm text-gray-500">Urgency: {problem.urgency}/10</span>
                        <span className="text-sm text-gray-500">Complexity: {problem.complexity}/10</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Solutions Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Lightbulb className="w-5 h-5" />
                <span>Proposed Solutions ({proposalData.solutions.length})</span>
              </CardTitle>
              <CardDescription>Recommended solutions with implementation details</CardDescription>
            </CardHeader>
            <CardContent>
              {proposalData.solutions.length === 0 ? (
                <p className="text-gray-500">No solutions proposed yet.</p>
              ) : (
                <div className="space-y-6">
                  {proposalData.solutions.map((solution) => (
                    <div key={solution.id} className="border-l-4 border-green-400 pl-4">
                      <h4 className="font-medium text-gray-900">{solution.title}</h4>
                      <p className="text-gray-700 mt-1">{solution.description}</p>
                      <div className="grid grid-cols-3 gap-4 mt-4">
                        <div>
                          <p className="text-sm font-medium text-gray-700">Feasibility</p>
                          <p className="text-sm text-gray-900">{solution.feasibility.overall}/10</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Impact</p>
                          <p className="text-sm text-gray-900">
                            {Math.round((solution.impact.shortTerm + solution.impact.longTerm) / 2)}/10
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Effort</p>
                          <p className="text-sm text-gray-900">{solution.effort.time} weeks</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Implementation Plan */}
          <Card>
            <CardHeader>
              <CardTitle>Implementation Plan</CardTitle>
              <CardDescription>Recommended next steps and timeline</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-semibold text-sm">1</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Review and Prioritize</p>
                    <p className="text-sm text-gray-600">Review the proposed solutions and prioritize based on impact and feasibility</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-semibold text-sm">2</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Develop Detailed Plans</p>
                    <p className="text-sm text-gray-600">Create detailed implementation plans for selected solutions</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-semibold text-sm">3</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Execute and Monitor</p>
                    <p className="text-sm text-gray-600">Implement solutions and monitor progress against defined metrics</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
