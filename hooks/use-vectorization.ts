'use client';

import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AppSettings, ProgressResponse} from '@/lib/types';
import {VectorizationService} from '@/lib/api/vectorization';

export function useVectorization(settings: AppSettings) {
    const [isRunning, setIsRunning] = useState(false);
    const [progress, setProgress] = useState<ProgressResponse | null>(null);
    const [completedTasks, setCompletedTasks] = useState<ProgressResponse[]>([]);
    const [runningTalkers, setRunningTalkers] = useState<Set<string>>(new Set());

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

    // Stop current vectorization
    const stopVectorization = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        setIsRunning(false);
    }, []);

    // Clear progress data
    const clearProgress = useCallback(() => {
        setProgress(null);
    }, []);

    // Delete completed task
    const deleteCompletedTask = useCallback(async (taskId: string) => {
        if (!serviceRef.current) return;

        try {
            await serviceRef.current.deleteProgress(taskId);
            setCompletedTasks(prev => prev.filter(task => task.taskId !== taskId));
        } catch (error) {
            console.error('Failed to delete task:', error);
        }
    }, []);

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

    // 获取同步状态
    const getSyncStatus = useCallback(async () => {
        if (!serviceRef.current) return [];
        return serviceRef.current.getSyncStatus();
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

        setIsRunning(true);
        setRunningTalkers(prev => {
            return new Set([...prev, talker]);
        });
        // 在启动前设置运行状态和清理错误，但不重置progress（避免闪烁）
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
                setRunningTalkers(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(talker);
                    return newSet;
                });
                setIsRunning(false);
                if (onError) {
                    onError(error);
                }
            },
            () => {
                setRunningTalkers(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(talker);
                    return newSet;
                });
                setIsRunning(false);
                if (onComplete) {
                    onComplete();
                }
            }
        );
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

    // 清空单个群的同步数据
    const clearGroupSyncData = useCallback(async (talker: string) => {
        if (!serviceRef.current) {
            throw new Error('Vectorization service not initialized');
        }
        return serviceRef.current.clearGroupSyncData(talker);
    }, []);

    return useMemo(() => ({
        isRunning,
        progress,
        completedTasks,
        stopVectorization,
        clearProgress,
        deleteCompletedTask,
        getSyncStatus,
        startSyncForGroup,
        updateGroupAutoSync,
        getGroupAutoSync,
        clearGroupSyncData,
        runningTalkers
    }), [
        isRunning,
        progress,
        completedTasks,
        runningTalkers
    ])
}