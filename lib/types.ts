// API Response Types
export interface ChatCompletionResponse {
    id: string;
    object: string;
    created: number;
    model: string;
    choices: ChatCompletionChoice[];
}

export interface ChatCompletionChoice {
    index: number;
    delta?: ChatCompletionDelta;
    finish_reason?: string | null;
}

export interface ChatCompletionDelta {
    role?: string;
    content?: string;
}

// WeChat API Types
export interface WeChat {
    session: {
        userName: string;
        nOrder: number;
        nickName: string;
        content: string;
        nTime: string;
    }[];
}

export interface WeChatChatroom {
    name: string;
    owner: string;
    users: WeChatUser[];
    remark: string;
    nickName: string;
}

export interface WeChatUser {
    userName: string;
    displayName: string;
}

export interface WeChatApiResponse<T> {
    items: T[];
}

// Vectorization Types
export interface VectorizationRequest {
    talker: string;
    time: string;
}

export interface VectorizationResponse {
    status: string;
    message: string;
}

export interface ProgressResponse {
    taskId: string;
    status: ProgressStatus;
    statusDescription: string;
    percentage: number;
    totalCount: number;
    processedCount: number;
    startTime: string;
    updateTime: string;
    errorMessage?: string;
    talker: string;
    timeRange: string;
    completed: boolean;
    failed: boolean;
}

export enum ProgressStatus {
    PENDING = 'PENDING',
    PROCESSING = 'PROCESSING',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED'
}

// Application State Types
export interface AppSettings {
    wechatApiUrl: string;
    backendApiUrl: string;
    openRouterApiKey: string;
}

// Chat Types
export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    context?: ChatContext;
}

export interface ChatContext {
    selectedGroups: string[];
    selectedMembers: string[];
}

export interface Conversation {
    id: string;
    title: string;
    messages: ChatMessage[];
    createdAt: Date;
    updatedAt: Date;
}

// Sync Status Types
export interface SyncStatus {
    talker: string;
    talkerName: string;
    lastSeq: number;
    lastSyncTime: string;
    status: 'completed' | 'failed' | 'processing' | 'pending';
    enabled?: boolean; // 添加自动同步启用状态
}

// 后端 SyncIncrementCheckpoint 对应的前端类型
export interface SyncIncrementCheckpoint {
    talker: string;
    talkerName: string;
    lastSeq: number;
    lastSyncTime: string;
}

// UI State Types
export interface UIState {
    sidebarOpen: boolean;
    currentView: 'default' | 'setup' | 'chat' | 'history' | 'sync';
    isLoading: boolean;
    error: string | null;
}


// Error Types
export interface ApiError {
    message: string;
    code?: number;
    details?: any;
}