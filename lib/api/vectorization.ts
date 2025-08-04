import {ApiClient} from './base';
import {
    ProgressResponse,
    SyncIncrementCheckpoint,
    SyncStatus,
    VectorizationRequest,
    VectorizationResponse
} from '@/lib/types';

export class VectorizationService extends ApiClient {
    constructor(baseUrl: string) {
        super(baseUrl);
    }

    async startVectorizationWithProgress(
        request: VectorizationRequest,
        onProgress: (progress: ProgressResponse) => void,
        onError: (error: Error) => void,
        onComplete: () => void
    ): Promise<() => void> {
        // 构建 GET 请求的 query parameters
        const params = new URLSearchParams();
        params.append('talker', request.talker);
        params.append('time', request.time);

        // 使用直接的API路由而不是通过rewrites转发，避免SSE连接问题
        const url = `/api/backend/sse/vectorization?baseUrl=${this.baseUrl}&${params.toString()}`;
        const eventSource = new EventSource(url);

        let isCompleted = false;

        // 清理连接的函数
        const cleanup = () => {
            if (eventSource.readyState !== EventSource.CLOSED) {
                eventSource.close();
            }
        };

        // 处理进度事件
        eventSource.addEventListener('progress', (event) => {
            if (isCompleted) return;

            try {
                const progress = JSON.parse(event.data) as ProgressResponse;
                onProgress(progress);
            } catch (parseError) {
                console.error('EventSource progress parse error:', parseError);
            }
        });

        // 处理完成事件
        eventSource.addEventListener('completed', (event) => {
            if (isCompleted) return;

            try {
                const progress = JSON.parse(event.data) as ProgressResponse;
                isCompleted = true;
                onProgress(progress); // 发送最终进度
                onComplete();
                cleanup();
            } catch (parseError) {
                console.error('EventSource completed parse error:', parseError);
                isCompleted = true;
                onComplete();
                cleanup();
            }
        });

        // 处理失败事件
        eventSource.addEventListener('failed', (event) => {
            if (isCompleted) return;

            try {
                const progress = JSON.parse(event.data) as ProgressResponse;
                isCompleted = true;
                onError(new Error(progress.errorMessage || 'Vectorization failed'));
                cleanup();
            } catch (parseError) {
                console.error('EventSource failed parse error:', parseError);
                isCompleted = true;
                onError(new Error('Vectorization failed'));
                cleanup();
            }
        });


        eventSource.onerror = (error) => {
            console.error('EventSource connection error:', error);
            if (!isCompleted) {
                isCompleted = true;
                onError(new Error('EventSource connection failed'));
                cleanup();
            }
        };

        // 返回清理函数，允许外部终止流
        return cleanup;
    }

    // 删除进度信息
    async deleteProgress(taskId: string): Promise<VectorizationResponse> {
        return this.delete<VectorizationResponse>(`/api/backend/proxy/api/vectorization/progress/${taskId}?baseUrl=${this.baseUrl}`);
    }

    // 获取已同步的群信息（对应后端 getSyncedChatlogs 接口）
    async getSyncedChatlogs(talker?: string): Promise<SyncIncrementCheckpoint[]> {
        let endpoint = `/api/backend/proxy/api/vectorization/chatlog/sync?baseUrl=${this.baseUrl}`;
        if (talker) {
            endpoint += `&talker=${encodeURIComponent(talker)}`;
        }
        return await this.get<SyncIncrementCheckpoint[]>(endpoint);
    }

    // 兼容原有接口，将 SyncIncrementCheckpoint 转换为 SyncStatus 格式
    async getSyncStatus(): Promise<SyncStatus[]> {
        const checkpoints = await this.getSyncedChatlogs();
        // 将 SyncIncrementCheckpoint 转换为 SyncStatus 格式
        return checkpoints.map(checkpoint => ({
            talker: checkpoint.talker,
            talkerName: checkpoint.talkerName,
            lastSeq: checkpoint.lastSeq,
            lastSyncTime: checkpoint.lastSyncTime,
            status: 'completed' as const, // 已同步的数据默认为完成状态
        }));
    }

    // 为特定群启动同步
    async startSyncForGroup(
        talker: string,
        timeRange: string,
        onProgress: (progress: ProgressResponse) => void,
        onError: (error: Error) => void,
        onComplete: () => void
    ): Promise<() => void> {
        const request: VectorizationRequest = {
            talker,
            time: timeRange
        };

        return this.startVectorizationWithProgress(request, onProgress, onError, onComplete);
    }

    // 更新群的自动同步设置
    async updateGroupAutoSync(talker: string, enabled: boolean): Promise<void> {
        await this.put(`/api/backend/proxy/api/chatlog/autosync?baseUrl=${this.baseUrl}`, {
            talker,
            enabled,
        })
    }

    // 获取群的自动同步配置
    async getAutoSyncConfig(): Promise<string[]> {
        return await this.get<string[]>(`/api/backend/proxy/api/chatlog/autosync?baseUrl=${this.baseUrl}`);
    }

    // 清空所有同步数据
    async clearAllSyncData(): Promise<void> {
        await this.delete(`/api/backend/proxy/api/vectorization/sync?baseUrl=${this.baseUrl}`);
    }

    // 清空单个群的同步数据
    async clearGroupSyncData(talker: string): Promise<void> {
        await this.delete(`/api/backend/proxy/api/vectorization/sync/${encodeURIComponent(talker)}?baseUrl=${this.baseUrl}`);
    }
}