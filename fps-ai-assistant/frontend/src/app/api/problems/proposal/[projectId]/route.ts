import { NextRequest } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { projectId: string } }
) {
  const { projectId } = params;
  const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  try {
    const response = await fetch(`${backendUrl}/api/problems/proposal/${projectId}`);

    if (!response.ok) {
      return new Response('Failed to fetch proposal data', { status: response.status });
    }

    const data = await response.json();
    return Response.json(data);
  } catch (error) {
    return new Response('Internal server error', { status: 500 });
  }
}