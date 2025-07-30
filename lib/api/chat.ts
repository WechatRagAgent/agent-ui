import { ChatCompletionResponse, ChatContext } from '@/lib/types';

export class ChatService {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  // Create SSE connection for streaming chat
  createChatStream(
    question: string,
    modelName: string,
    apiKey: string,
    context?: ChatContext
  ): EventSource {
    // Format context information into question text
    let formattedQuestion = question;
    
    if (context && (context.selectedGroups?.length || context.selectedMembers?.length)) {
      const contextData = {
        groups: context.selectedGroups || [],
        members: context.selectedMembers || []
      };
      
      // Embed context as JSON prefix for easy backend parsing
      formattedQuestion = `[CONTEXT]${JSON.stringify(contextData)}[/CONTEXT]\n${question}`;
    }

    const params = new URLSearchParams({
      question: formattedQuestion,
      modelName,
      apiKey,
    });

    const url = `/api/backend/sse/chat?baseUrl=${this.baseUrl}&${params.toString()}`;
    return new EventSource(url);
  }

  // Parse SSE data into ChatCompletionResponse
  parseSSEData(data: string): ChatCompletionResponse | null {
    try {
      return JSON.parse(data) as ChatCompletionResponse;
    } catch (error) {
      console.error('Failed to parse SSE data:', error);
      return null;
    }
  }
}