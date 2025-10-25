import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, FileText, Search, Lightbulb } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-foreground mb-6">
            FPS AI Assistant
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            AI-powered Facts, Problems, Solutions application for structured critical thinking and decision-making
          </p>

          <div className="flex gap-4 justify-center mb-12">
            <Link href="/dashboard">
              <Button size="lg">
                Get Started
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/docs">
              <Button variant="outline" size="lg">
                Documentation
              </Button>
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-12 h-12 bg-primary/10 rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Facts</h3>
                <p className="text-muted-foreground">
                  Gather and structure information with AI-powered analysis and categorization
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-12 h-12 bg-problems/10 rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <Search className="h-6 w-6 text-problems" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Problems</h3>
                <p className="text-muted-foreground">
                  Identify root causes and formulate clear problem statements using AI analysis
                </p>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardContent className="pt-6">
                <div className="w-12 h-12 bg-solutions/10 rounded-lg mx-auto mb-4 flex items-center justify-center">
                  <Lightbulb className="h-6 w-6 text-solutions" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Solutions</h3>
                <p className="text-muted-foreground">
                  Generate creative solutions and action plans with AI-powered ideation
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap justify-center gap-2 mb-8">
            <Badge variant="secondary">Next.js</Badge>
            <Badge variant="secondary">FastAPI</Badge>
            <Badge variant="secondary">AI-Powered</Badge>
            <Badge variant="secondary">React</Badge>
            <Badge variant="secondary">TypeScript</Badge>
          </div>

          <p className="text-muted-foreground text-sm">
            Built with modern web technologies for the best user experience
          </p>
        </div>
      </div>
    </div>
  )
}