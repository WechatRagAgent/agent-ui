'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {AppSettings, ProgressResponse, VectorizationRequest} from '@/lib/types';
import {VectorizationService} from '@/lib/api/vectorization';

export function useVectorization(settings: AppSettings) {
    const [isRunning, setIsRunning] = useState(false);
    const [progress, setProgress] = useState<ProgressResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [completedTasks, setCompletedTasks] = useState<ProgressResponse[]>([]);

    const serviceRef = useRef<VectorizationService | null>(null);
    const abortControllerRef = useRef<{ abort: () => void } | null>(null);

    // Initialize service when URL changes
    useEffect(() => {
        serviceRef.current = new VectorizationService(settings.backendApiUrl);
    }, [settings.backendApiUrl]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []);

    // Start vectorization process
    const startVectorization = useCallback(async (request: VectorizationRequest) => {
        if (!serviceRef.current) {
            const error = new Error('Vectorization service not initialized');
            setError(error.message);
            return;
        }

        if (isRunning) {
            console.warn('Vectorization already running');
            return;
        }

        setIsRunning(true);
        setError(null);
        setProgress(null);

        try {
            const cleanup = await serviceRef.current.startVectorizationWithProgress(
                request,
                (progressData) => {
                    setProgress(progressData);
                },
                (error) => {
                    setError(error.message);
                    setIsRunning(false);
                },
                () => {
                    setIsRunning(false);

                    // Move current progress to completed tasks
                    if (progress) {
                        setCompletedTasks(prev => [...prev, progress]);
                    }
                }
            );

            // 存储清理函数，替代 AbortController
            abortControllerRef.current = {abort: cleanup};
        } catch (error) {
            const err = error instanceof Error ? error : new Error('Vectorization failed');
            setError(err.message);
            setIsRunning(false);
        }
    }, [isRunning, progress]);

    // Stop current vectorization
    const stopVectorization = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        setIsRunning(false);
        setError(null);
    }, []);

    // Clear progress data
    const clearProgress = useCallback(() => {
        setProgress(null);
        setError(null);
    }, []);

    // Delete completed task
    const deleteCompletedTask = useCallback(async (taskId: string) => {
        if (!serviceRef.current) return;

        try {
            await serviceRef.current.deleteProgress(taskId);
            setCompletedTasks(prev => prev.filter(task => task.taskId !== taskId));
        } catch (error) {
            console.error('Failed to delete task:', error);
            const err = error instanceof Error ? error : new Error('Failed to delete task');
        }
    }, []);

    // Get vectorization status
    const getStatus = useCallback(() => {
        if (isRunning && progress) {
            return {
                status: 'running' as const,
                percentage: progress.percentage,
                totalCount: progress.totalCount,
                processedCount: progress.processedCount,
                timeRemaining: calculateTimeRemaining(progress),
            };
        }

        if (error) {
            return {
                status: 'error' as const,
                error,
            };
        }

        return {
            status: 'idle' as const,
        };
    }, [isRunning, progress, error]);

    // Calculate estimated time remaining
    const calculateTimeRemaining = (progress: ProgressResponse): string => {
        if (!progress.startTime || progress.percentage === 0) {
            return 'Calculating...';
        }

        const startTime = new Date(progress.startTime).getTime();
        const currentTime = Date.now();
        const elapsedTime = currentTime - startTime;
        const remainingPercentage = 100 - progress.percentage;

        if (remainingPercentage === 0) {
            return 'Almost done...';
        }

        const estimatedTotalTime = (elapsedTime / progress.percentage) * 100;
        const estimatedRemainingTime = estimatedTotalTime - elapsedTime;

        if (estimatedRemainingTime < 60000) {
            return 'Less than a minute';
        }

        const minutes = Math.ceil(estimatedRemainingTime / 60000);
        return `~${minutes} minute${minutes > 1 ? 's' : ''}`;
    };

    // Check if vectorization is needed
    const isVectorizationNeeded = useCallback((groups: string[], dateRange: { start: string; end: string }) => {
        // Simple heuristic - if no completed tasks or date range changed
        if (completedTasks.length === 0) return true;

        // Check if any of the selected groups need vectorization
        const hasRecentTask = completedTasks.some(task =>
            groups.some(group => task.talker.includes(group)) &&
            task.timeRange.includes(dateRange.start) &&
            task.timeRange.includes(dateRange.end)
        );

        return !hasRecentTask;
    }, [completedTasks]);

    // 获取同步状态
    const getSyncStatus = useCallback(async () => {
        if (!serviceRef.current) return [];
        return serviceRef.current.getSyncStatus();
    }, []);

    // 获取同步统计
    const getSyncSummary = useCallback(async () => {
        if (!serviceRef.current) {
            return {
                totalGroups: 0,
                syncedGroups: 0,
                processingGroups: 0,
                failedGroups: 0,
            };
        }
        return serviceRef.current.getSyncSummary();
    }, []);

    // 为特定群启动同步
    const startSyncForGroup = useCallback(async (
        talker: string,
        timeRange: string,
        onProgress: (progress: ProgressResponse) => void,
        onError: (error: Error) => void,
        onComplete: () => void
    ) => {
        if (!serviceRef.current) {
            const error = new Error('Vectorization service not initialized');
            if (onError) onError(error);
            return;
        }

        try {
            // 在启动前设置运行状态和清理错误，但不重置progress（避免闪烁）
            setIsRunning(true);
            setError(null);

            return serviceRef.current.startSyncForGroup(
                talker,
                timeRange,
                (progressData) => {
                    console.log('Hook received progress data, updating state:', progressData);
                    setProgress(progressData);
                    if (onProgress) {
                        onProgress(progressData);
                    }
                },
                (error) => {
                    setError(error.message);
                    setIsRunning(false);
                    if (onError) {
                        onError(error);
                    }
                },
                () => {
                    setIsRunning(false);
                    if (onComplete) {
                        onComplete();
                    }
                }
            );
        } catch (error) {
            const err = error instanceof Error ? error : new Error('Sync failed');
            setError(err.message);
            setIsRunning(false);
            if (onError) {
                onError(err);
            }
        }
    }, []);

    // 更新群的自动同步设置
    const updateGroupAutoSync = useCallback(async (talker: string, enabled: boolean) => {
        if (!serviceRef.current) {
            throw new Error('Vectorization service not initialized');
        }

        return serviceRef.current.updateGroupAutoSync(talker, enabled);
    }, []);

    // 获取群的自动同步配置
    const getGroupAutoSync = useCallback(async () => {
        if (!serviceRef.current) {
            throw new Error('Vectorization service not initialized');
        }
        return serviceRef.current.getAutoSyncConfig();
    }, []);

    return {
        isRunning,
        progress,
        error,
        completedTasks,
        startVectorization,
        stopVectorization,
        clearProgress,
        deleteCompletedTask,
        getStatus,
        isVectorizationNeeded,
        setError,
        // 新增的同步相关方法
        getSyncStatus,
        getSyncSummary,
        startSyncForGroup,
        updateGroupAutoSync,
        getGroupAutoSync
    };
}