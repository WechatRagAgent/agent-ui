'use client';

import {useCallback, useEffect, useState} from 'react';
import {useApp} from '@/contexts/app-context';
import {SyncStatus} from '@/lib/types';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {Badge} from '@/components/ui/badge';
import {ScrollArea} from '@/components/ui/scroll-area';
import {AlertCircle, ArrowLeft, CheckCircle, Clock, Database, Plus, RefreshCw, Settings, XCircle} from 'lucide-react';
import {SyncProgressMonitor} from './sync-progress-monitor';
import {NewSyncDialog} from './new-sync-dialog';
import {Switch} from '@/components/ui/switch';

export function SyncView() {
    const {vectorization, setCurrentView} = useApp();
    const [syncStatuses, setSyncStatuses] = useState<SyncStatus[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [showNewSyncDialog, setShowNewSyncDialog] = useState(false);
    const [updatingAutoSync, setUpdatingAutoSync] = useState<{ [key: string]: boolean }>({});
    const [syncSummary, setSyncSummary] = useState({
        totalGroups: 0,
        syncedGroups: 0,
        processingGroups: 0,
        failedGroups: 0,
    });

    // 切换群自动同步设置
    const toggleGroupAutoSync = useCallback(async (talker: string, enabled: boolean) => {
        setUpdatingAutoSync(prev => ({...prev, [talker]: true}));
        try {
            await vectorization.updateGroupAutoSync(talker, enabled);
            const talkersAutoSync = await vectorization.getGroupAutoSync()
            talkersAutoSync.forEach((item) => {
                setSyncStatuses(prev => {
                    return prev.map(status => {
                        return status.talker === item ? {...status, enabled: enabled} : status;
                    })
                })
            })
            await refreshSyncStatus()
        } catch (error) {
            console.error('更新自动同步设置失败:', error);
        } finally {
            setUpdatingAutoSync(prev => ({...prev, [talker]: false}));
        }
    }, [vectorization]);

    // 刷新同步状态
    const refreshSyncStatus = useCallback(async () => {
        setIsRefreshing(true);
        try {
            const statuses = await vectorization.getSyncStatus();
            const talkersAutoSync = await vectorization.getGroupAutoSync()
            talkersAutoSync.forEach((item) => {
                statuses.forEach((status) => {
                    if (status.talker === item) {
                        status.enabled = true;
                    }
                })
            })
            setSyncStatuses(statuses);

            const summary = await vectorization.getSyncSummary();
            setSyncSummary(summary);
        } catch (error) {
            console.error('刷新同步状态失败:', error);
        } finally {
            setIsRefreshing(false);
        }
    }, [vectorization]);

    // 初始加载
    useEffect(() => {
        refreshSyncStatus();
    }, [refreshSyncStatus]);

    // 状态图标和颜色
    const getStatusInfo = (status: SyncStatus['status']) => {
        switch (status) {
            case 'completed':
                return {
                    icon: CheckCircle,
                    color: 'text-green-600',
                    bgColor: 'bg-green-50',
                    variant: 'default' as const
                };
            case 'processing':
                return {icon: Clock, color: 'text-blue-600', bgColor: 'bg-blue-50', variant: 'secondary' as const};
            case 'failed':
                return {icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-50', variant: 'destructive' as const};
            case 'pending':
                return {
                    icon: AlertCircle,
                    color: 'text-yellow-600',
                    bgColor: 'bg-yellow-50',
                    variant: 'outline' as const
                };
        }
    };

    // 格式化时间
    const formatTime = (timestamp: number) => {
        try {
            return new Date(timestamp).toLocaleString('zh-CN');
        } catch {
            return timestamp;
        }
    };

    return (
        <div className="h-full flex flex-col">
            {/* 头部区域 */}
            <div className="flex-none p-6 border-b">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setCurrentView('chat')}
                            className="text-muted-foreground hover:text-foreground"
                        >
                            <ArrowLeft className="w-5 h-5"/>
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold">数据同步管理</h1>
                            <p className="text-muted-foreground mt-1">管理微信群数据的向量化同步状态</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={refreshSyncStatus}
                            disabled={isRefreshing}
                        >
                            <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`}/>
                            刷新
                        </Button>
                        <Button
                            onClick={() => setShowNewSyncDialog(true)}
                            size="sm"
                        >
                            <Plus className="w-4 h-4 mr-2"/>
                            新建同步
                        </Button>
                    </div>
                </div>

                {/* 统计概览 */}
                <div className="grid grid-cols-4 gap-4 mt-6">
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-2">
                                <Database className="w-4 h-4 text-muted-foreground"/>
                                <div>
                                    <p className="text-sm text-muted-foreground">总群数</p>
                                    <p className="text-2xl font-bold">{syncSummary.totalGroups}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-2">
                                <CheckCircle className="w-4 h-4 text-green-600"/>
                                <div>
                                    <p className="text-sm text-muted-foreground">已同步</p>
                                    <p className="text-2xl font-bold text-green-600">{syncSummary.syncedGroups}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-2">
                                <Clock className="w-4 h-4 text-blue-600"/>
                                <div>
                                    <p className="text-sm text-muted-foreground">同步中</p>
                                    <p className="text-2xl font-bold text-blue-600">{syncSummary.processingGroups}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-2">
                                <XCircle className="w-4 h-4 text-red-600"/>
                                <div>
                                    <p className="text-sm text-muted-foreground">失败</p>
                                    <p className="text-2xl font-bold text-red-600">{syncSummary.failedGroups}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* 主体内容区域 */}
            <div className="flex-1 p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
                    {/* 同步状态列表 */}
                    <Card>
                        <CardHeader>
                            <CardTitle>同步状态列表</CardTitle>
                            <CardDescription>
                                查看所有群的同步状态和进度
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-[400px]">
                                {syncStatuses.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <Database className="w-12 h-12 mx-auto mb-4 opacity-50"/>
                                        <p>暂无同步记录</p>
                                        <p className="text-sm mt-1">点击"新建同步"开始数据同步</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {syncStatuses.map((status, index) => {
                                            const statusInfo = getStatusInfo(status.status);
                                            const StatusIcon = statusInfo.icon;

                                            return (
                                                <div key={index} className="p-4 rounded-lg border">
                                                    <div className="flex items-start justify-between">
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <StatusIcon className={`w-4 h-4 ${statusInfo.color}`}/>
                                                                <h3 className="font-medium">{status.talkerName}</h3>
                                                                <Badge variant={statusInfo.variant}>
                                                                    {status.status === 'completed' && '已完成'}
                                                                    {status.status === 'processing' && '同步中'}
                                                                    {status.status === 'failed' && '失败'}
                                                                    {status.status === 'pending' && '待处理'}
                                                                </Badge>
                                                            </div>

                                                            <div className="space-y-2">
                                                                <div
                                                                    className="flex items-center gap-4 text-sm text-muted-foreground">
                                                                    <span>上次同步: {status.lastSyncTime} | 最新消息: {formatTime(status.lastSeq)}</span>
                                                                </div>

                                                                {/* 自动同步设置 */}
                                                                <div
                                                                    className="flex items-center justify-between pt-2 border-t">
                                                                    <div className="flex items-center gap-2 text-sm">
                                                                        <Settings className="w-3 h-3"/>
                                                                        <span>自动同步</span>
                                                                    </div>
                                                                    <Switch
                                                                        checked={status.enabled || false}
                                                                        onCheckedChange={(checked) => toggleGroupAutoSync(status.talker, checked)}
                                                                        disabled={updatingAutoSync[status.talker] || false}
                                                                        className="scale-75"
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </ScrollArea>
                        </CardContent>
                    </Card>

                    {/* 实时进度监控 */}
                    <SyncProgressMonitor/>
                </div>
            </div>

            {/* 新建同步对话框 */}
            <NewSyncDialog
                open={showNewSyncDialog}
                onOpenChange={setShowNewSyncDialog}
                onSyncCreated={refreshSyncStatus}
            />
        </div>
    );
}