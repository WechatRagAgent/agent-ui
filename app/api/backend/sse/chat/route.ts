import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const baseUrl = searchParams.get('baseUrl') || process.env.BACKEND_API_URL;
  const question = searchParams.get('question');
  const modelName = searchParams.get('modelName');
  const apiKey = searchParams.get('apiKey');

  if (!question || !modelName || !apiKey) {
    return new Response('Missing required parameters', { status: 400 });
  }

  try {
    // Build query parameters for backend (only supported params)
    const backendParams = new URLSearchParams({
      question,
      modelName,
      apiKey,
    });

    // Forward GET request to correct backend endpoint with query parameters
    const response = await fetch(`${baseUrl}/api/chat?${backendParams.toString()}`, {
      method: 'GET',
      headers: {
        'Accept': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    });

    if (!response.ok) {
      throw new Error(`Backend responded with ${response.status}: ${response.statusText}`);
    }

    // Return SSE stream with proper headers
    return new Response(response.body, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  } catch (error) {
    console.error('Chat proxy error:', error);
    
    // Return error as SSE event
    const errorMessage = `data: ${JSON.stringify({
      error: 'Chat service unavailable',
      details: error instanceof Error ? error.message : 'Unknown error'
    })}\n\n`;
    
    return new Response(errorMessage, {
      status: 500,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  }
}

// Handle OPTIONS for CORS preflight
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}