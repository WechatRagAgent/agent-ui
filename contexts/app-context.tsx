'use client';

import {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {AppSettings, Conversation, SyncStatus, UIState} from '@/lib/types';
import {useSettings} from '@/hooks/use-settings';
import {useChat} from '@/hooks/use-chat';
import {useVectorization} from '@/hooks/use-vectorization';
import {useWeChat} from '@/hooks/use-wechat';

interface AppContextType {
    // Settings
    settingIsInitialized: boolean;
    settings: AppSettings;
    updateSettings: (settings: AppSettings) => void;
    isSetupComplete: () => boolean;

    // UI State
    uiState: UIState;
    setCurrentView: (view: UIState['currentView']) => void;
    setSidebarOpen: (open: boolean) => void;
    setLoading: (loading: boolean) => void;

    // Chat
    chat: ReturnType<typeof useChat>;

    // Vectorization
    vectorization: ReturnType<typeof useVectorization>;
    runningTalkers: Set<string>;

    // WeChat
    wechat: ReturnType<typeof useWeChat>;
    wechatServiceIsReady: boolean;

    // Conversations
    conversations: Conversation[];
    saveConversation: (conversation: Conversation) => void;
    deleteConversation: (id: string) => void;
    loadConversation: (id: string) => void;

    // Sync Status
    syncStatus: SyncStatus[];
    refreshSyncStatus: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const CONVERSATIONS_KEY = 'wechat-rag-conversations';

export function AppProvider({children}: { children: React.ReactNode }) {
    const settingsHook = useSettings();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [syncStatus, setSyncStatus] = useState<SyncStatus[]>([]);
    const [uiState, setUIState] = useState<UIState>({
        sidebarOpen: true,
        currentView: 'default',
        isLoading: false,
        error: null,
    });
    const chat = useChat(settingsHook.settings);
    const vectorization = useVectorization(settingsHook.settings);
    const wechat = useWeChat(settingsHook.settings);

    // Load conversations from localStorage
    useEffect(() => {
        try {
            const stored = localStorage.getItem(CONVERSATIONS_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                setConversations(parsed.map((conv: any) => ({
                    ...conv,
                    createdAt: new Date(conv.createdAt),
                    updatedAt: new Date(conv.updatedAt),
                    messages: conv.messages.map((msg: any) => ({
                        ...msg,
                        timestamp: new Date(msg.timestamp),
                    })),
                })));
            }
        } catch (error) {
            console.error('Failed to load conversations:', error);
        }
    }, []);

    // Save conversations to localStorage
    const saveConversationsToStorage = (convs: Conversation[]) => {
        try {
            localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(convs));
        } catch (error) {
            console.error('Failed to save conversations:', error);
        }
    };

    // Context methods
    const setCurrentView = (view: UIState['currentView']) => {
        setUIState(prev => ({...prev, currentView: view}));
    };

    const setSidebarOpen = (open: boolean) => {
        setUIState(prev => ({...prev, sidebarOpen: open}));
    };

    const setLoading = (loading: boolean) => {
        setUIState(prev => ({...prev, isLoading: loading}));
    };

    const saveConversation = useCallback((conversation: Conversation) => {
        setConversations(prev => {
            const index = prev.findIndex(c => c.id === conversation.id);
            const newConversations = index >= 0
                ? prev.map(c => c.id === conversation.id ? conversation : c)
                : [...prev, conversation];

            saveConversationsToStorage(newConversations);
            return newConversations;
        });
    }, []);

    const deleteConversation = useCallback((id: string) => {
        setConversations(prev => {
            const newConversations = prev.filter(c => c.id !== id);
            saveConversationsToStorage(newConversations);
            return newConversations;
        });
    }, []);

    const loadConversation = useCallback((id: string) => {
        const conversation = conversations.find(c => c.id === id);
        if (conversation) {
            chat.loadConversation(conversation);
            setCurrentView('chat');
        }
    }, [conversations, chat.loadConversation, setCurrentView]);

    // 刷新同步状态
    const refreshSyncStatus = useCallback(async () => {
        console.log(`刷新同步状态...`);
        try {
            const [statuses, talkersAutoSync] = await Promise.all([
                vectorization.getSyncStatus(),
                vectorization.getGroupAutoSync(),
            ]);
            // 更新状态逻辑
            setSyncStatus(statuses.map(status => ({
                ...status,
                enabled: talkersAutoSync.includes(status.talker),
            })))
        } catch (error) {
            console.error('刷新同步状态失败:', error);
        }
    }, [vectorization]);

    // Auto-save conversations when chat messages change
    useEffect(() => {
        if (chat.messages.length > 0) {
            // Generate a conversation title from the first user message
            const firstUserMessage = chat.messages.find(msg => msg.role === 'user');
            let title = '未命名对话';
            if (firstUserMessage?.content) {
                title = firstUserMessage.content.slice(0, 50) + (firstUserMessage.content.length > 50 ? '...' : '');
            }

            // Save the conversation
            const conversation = chat.saveConversation(title);
            saveConversation(conversation);
        }
    }, [chat.messages, saveConversation]);

    const value: AppContextType = {
        // Settings
        settingIsInitialized: settingsHook.isInitialized,
        settings: settingsHook.settings,
        updateSettings: settingsHook.saveSettings,
        isSetupComplete: settingsHook.isSetupComplete,

        // UI State
        uiState,
        setCurrentView,
        setSidebarOpen,
        setLoading,

        // Chat
        chat,

        // Vectorization
        vectorization,
        runningTalkers: vectorization.runningTalkers,

        // WeChat
        wechat,
        wechatServiceIsReady: wechat.isServiceReady,

        // Conversations
        conversations,
        saveConversation,
        deleteConversation,
        loadConversation,

        // Sync Status
        syncStatus,
        refreshSyncStatus,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
}

export function useApp() {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
}