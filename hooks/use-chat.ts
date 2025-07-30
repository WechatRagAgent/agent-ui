'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {AppSettings, ChatContext, ChatMessage, Conversation} from '@/lib/types';
import {ChatService} from '@/lib/api/chat';

export function useChat(settings: AppSettings) {
    const [selectedModel, setSelectedModel] = useState<string>();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null);

    const eventSourceRef = useRef<EventSource | null>(null);
    const chatServiceRef = useRef<ChatService | null>(null);
    const currentMessageRef = useRef<string>('');
    const currentMessageIdRef = useRef<string | null>(null);

    // Initialize chat service when URL changes
    useEffect(() => {
        chatServiceRef.current = new ChatService(settings.backendApiUrl);
    }, [settings.backendApiUrl]);

    // Cleanup event source on unmount
    useEffect(() => {
        return () => {
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
            }
        };
    }, []);

    // Generate unique message ID
    const generateMessageId = () => Math.random().toString(36).substring(2, 15);

    // Add user message
    const addUserMessage = useCallback((content: string, context?: ChatContext): ChatMessage => {
        const message: ChatMessage = {
            id: generateMessageId(),
            role: 'user',
            content,
            timestamp: new Date(),
            context,
        };

        setMessages(prev => [...prev, message]);
        return message;
    }, []);

    // Add or update assistant message
    const updateAssistantMessage = useCallback((content: string, messageId?: string) => {
        const id = messageId || generateMessageId();

        setMessages(prev => {
            const existingIndex = prev.findIndex(msg => msg.id === id);
            const message: ChatMessage = {
                id,
                role: 'assistant',
                content,
                timestamp: new Date(),
            };

            if (existingIndex >= 0) {
                // Update existing message
                const newMessages = [...prev];
                newMessages[existingIndex] = message;
                return newMessages;
            } else {
                // Add new message
                return [...prev, message];
            }
        });

        return id;
    }, []);

    // Send message with streaming response
    const sendMessage = useCallback(async (
        content: string,
        context?: ChatContext
    ) => {
        if (!chatServiceRef.current) {
            const error = new Error('Chat service not initialized');
            setError(error.message);
            return;
        }

        if (!settings.openRouterApiKey || !selectedModel) {
            const error = new Error('API key and model are required');
            setError(error.message);
            return;
        }

        setIsLoading(true);
        setIsStreaming(true);
        setError(null);

        // Add user message
        addUserMessage(content, context);

        // Initialize assistant message
        currentMessageRef.current = '';
        currentMessageIdRef.current = generateMessageId();

        try {
            // Close existing connection
            if (eventSourceRef.current) {
                eventSourceRef.current.close();
            }

            // Create new SSE connection
            const eventSource = chatServiceRef.current.createChatStream(
                content,
                selectedModel,
                settings.openRouterApiKey,
                context
            );
            eventSourceRef.current = eventSource;

            // Track if stream completed normally
            let streamCompleted = false;

            eventSource.onopen = () => {
                setIsLoading(false);
            };

            eventSource.onmessage = (event) => {
                const response = chatServiceRef.current?.parseSSEData(event.data);

                // Debug: Log the response to see the actual structure
                // console.log('SSE Response:', response);

                if (response && response.choices[0]?.delta?.content) {
                    const deltaContent = response.choices[0].delta.content;
                    currentMessageRef.current += deltaContent;

                    if (currentMessageIdRef.current) {
                        updateAssistantMessage(currentMessageRef.current, currentMessageIdRef.current);
                    }
                }

                // Check for completion
                if (response && response.choices[0]) {
                    const finishReason = response.choices[0].finish_reason;
                    if (finishReason === 'stop') {
                        console.log('Stream completed normally');
                        streamCompleted = true; // Mark as normally completed
                        setIsStreaming(false);
                        // Let the server close the connection naturally when stream completes
                    }
                }
            };

            eventSource.onerror = (event) => {
                // Only log error if stream didn't complete normally
                if (!streamCompleted) {
                    console.error('SSE connection error:', event);
                    const error = new Error('Connection to chat service failed');
                    setError(error.message);
                    setIsLoading(false);
                    setIsStreaming(false);
                }
                // Always close on error, but silently if stream completed
                eventSource.close();
            };

        } catch (error) {
            const err = error instanceof Error ? error : new Error('Failed to send message');
            setError(err.message);
            setIsLoading(false);
            setIsStreaming(false);
        }
    }, [settings.openRouterApiKey, selectedModel, addUserMessage, updateAssistantMessage]);

    // Stop current streaming
    const stopStreaming = useCallback(() => {
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }
        setIsStreaming(false);
        setIsLoading(false);
    }, []);

    // Clear conversation
    const clearConversation = useCallback(() => {
        setMessages([]);
        setError(null);
        setCurrentConversation(null);
        stopStreaming();
    }, [stopStreaming]);

    // Load conversation
    const loadConversation = useCallback((conversation: Conversation) => {
        setMessages(conversation.messages);
        setCurrentConversation(conversation);
        setError(null);
        stopStreaming();
    }, [stopStreaming]);

    // Save current conversation
    const saveConversation = useCallback((title?: string): Conversation => {
        // 检查是否有新消息被添加（只有消息数量增加时才更新 updatedAt）
        const hasNewMessage = !currentConversation || messages.length > currentConversation.messages.length;

        const conversation: Conversation = {
            id: currentConversation?.id || generateMessageId(),
            title: title || `Conversation ${new Date().toLocaleDateString()}`,
            messages: [...messages],
            createdAt: currentConversation?.createdAt || new Date(),
            // 只有在有新消息时才更新时间戳，否则保持原有时间
            updatedAt: hasNewMessage ? new Date() : (currentConversation?.updatedAt || new Date()),
        };

        setCurrentConversation(conversation);
        return conversation;
    }, [messages, currentConversation]);

    return {
        selectedModel,
        setSelectedModel,
        messages,
        isLoading,
        isStreaming,
        error,
        currentConversation,
        sendMessage,
        stopStreaming,
        clearConversation,
        loadConversation,
        saveConversation,
        setError,
    };
}