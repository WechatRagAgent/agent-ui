'use client';

import {useEffect, useState} from 'react';
import {useApp} from '@/contexts/app-context';
import {ProgressResponse} from '@/lib/types';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {Progress} from '@/components/ui/progress';
import {Badge} from '@/components/ui/badge';
import {Activity, Square} from 'lucide-react';

export function SyncProgressMonitor() {
    const {vectorization} = useApp();
    const [activeProgress, setActiveProgress] = useState<ProgressResponse | null>(null);

    // 监听向量化进度
    useEffect(() => {
        if (vectorization.progress) {
            setActiveProgress(vectorization.progress);
        }
    }, [vectorization.progress]);

    // 格式化时间
    const formatTime = (timeString: string) => {
        try {
            return new Date(timeString).toLocaleString('zh-CN');
        } catch {
            return timeString;
        }
    };

    // 计算剩余时间
    const calculateTimeRemaining = (progress: ProgressResponse): string => {
        if (!progress.startTime || progress.percentage === 0) {
            return '计算中...';
        }

        const startTime = new Date(progress.startTime).getTime();
        const currentTime = Date.now();
        const elapsedTime = currentTime - startTime;
        const remainingPercentage = 100 - progress.percentage;

        if (remainingPercentage === 0) {
            return '即将完成...';
        }

        const estimatedTotalTime = (elapsedTime / progress.percentage) * 100;
        const estimatedRemainingTime = estimatedTotalTime - elapsedTime;

        if (estimatedRemainingTime < 60000) {
            return '不到1分钟';
        }

        const minutes = Math.ceil(estimatedRemainingTime / 60000);
        return `约 ${minutes} 分钟`;
    };

    // 获取状态颜色
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'COMPLETED':
                return 'text-green-600';
            case 'PROCESSING':
                return 'text-blue-600';
            case 'FAILED':
                return 'text-red-600';
            default:
                return 'text-gray-600';
        }
    };

    // 获取状态标签
    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'COMPLETED':
                return '已完成';
            case 'PROCESSING':
                return '进行中';
            case 'FAILED':
                return '失败';
            case 'PENDING':
                return '等待中';
            default:
                return status;
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5"/>
                    实时进度监控
                </CardTitle>
                <CardDescription>
                    监控当前同步任务的实时进度
                </CardDescription>
            </CardHeader>
            <CardContent>
                {/* 当前进行中的任务 */}
                {vectorization.isRunning && activeProgress ? (
                    <div className="space-y-4">
                        <div className="p-4 rounded-lg bg-blue-50 border-blue-200 border">
                            <div className="flex items-center justify-between mb-3">
                                <div>
                                    <h3 className="font-medium text-blue-900">{activeProgress.talker}</h3>
                                    <p className="text-sm text-blue-700">
                                        {activeProgress.timeRange}
                                    </p>
                                </div>
                                <Badge variant="secondary">
                                    <Activity className="w-3 h-3 mr-1"/>
                                    {getStatusLabel(activeProgress.status)}
                                </Badge>
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span>同步进度</span>
                                        <span>{activeProgress.percentage.toFixed(1)}%</span>
                                    </div>
                                    <Progress value={activeProgress.percentage} className="h-2"/>
                                </div>

                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <p className="text-muted-foreground">已处理</p>
                                        <p className="font-medium">
                                            {activeProgress.processedCount.toLocaleString()} / {activeProgress.totalCount.toLocaleString()}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground">预计剩余</p>
                                        <p className="font-medium">
                                            {calculateTimeRemaining(activeProgress)}
                                        </p>
                                    </div>
                                </div>

                                <div className="text-xs text-muted-foreground">
                                    开始时间: {formatTime(activeProgress.startTime)}
                                </div>

                                <div className="flex gap-2 mt-3">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => vectorization.stopVectorization()}
                                    >
                                        <Square className="w-3 h-3 mr-1"/>
                                        停止
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-8 text-muted-foreground">
                        <Activity className="w-12 h-12 mx-auto mb-4 opacity-50"/>
                        <p>当前没有正在运行的同步任务</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}