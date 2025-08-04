'use client';

import {useEffect, useState} from 'react';
import {useApp} from '@/contexts/app-context';
import {SyncStatus, WeChatChatroom} from '@/lib/types';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from '@/components/ui/dialog';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Checkbox} from '@/components/ui/checkbox';
import {ScrollArea} from '@/components/ui/scroll-area';
import {Alert, AlertDescription} from '@/components/ui/alert';
import {AlertCircle, Calendar, Loader2, Users} from 'lucide-react';

interface NewSyncDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSyncCreated: () => void;
}

export function NewSyncDialog({open, onOpenChange, onSyncCreated}: NewSyncDialogProps) {
    const {vectorization, wechat, refreshSyncStatus} = useApp();
    const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
    const [timeRange, setTimeRange] = useState({
        start: '',
        end: ''
    });
    const [availableGroups, setAvailableGroups] = useState<WeChatChatroom[]>([]);
    const [syncStatuses, setSyncStatuses] = useState<SyncStatus[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loadingGroups, setLoadingGroups] = useState(false);

    // 生成时间范围选项
    const getTimeRangePresets = () => {
        const now = new Date();
        const presets = [
            {
                label: '最近1天',
                start: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                end: now.toISOString().split('T')[0]
            },
            {
                label: '最近3天',
                start: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                end: now.toISOString().split('T')[0]
            },
            {
                label: '最近1周',
                start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                end: now.toISOString().split('T')[0]
            },
            {
                label: '最近1个月',
                start: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                end: now.toISOString().split('T')[0]
            }
        ];
        return presets;
    };

    // 加载可用群列表
    const loadAvailableGroups = async () => {
        setLoadingGroups(true);
        try {
            // 同时加载可用群和已同步群状态
            const [chatrooms, syncStatusList] = await Promise.all([
                wechat.getChatrooms(),
                vectorization.getSyncStatus()
            ]);

            setSyncStatuses(syncStatusList);

            // 过滤掉已经同步的群
            const syncedTalkers = new Set(syncStatusList.map(status => status.talker));
            const syncedTalkerNames = new Set(syncStatusList.map(status => status.talkerName));

            const filteredGroups = chatrooms.filter(group =>
                !syncedTalkers.has(group.name) && !syncedTalkerNames.has(group.nickName || group.name)
            );

            setAvailableGroups(filteredGroups);

            if (filteredGroups.length === 0 && chatrooms.length > 0) {
                console.log('所有群都已同步，没有可用的新群');
            }
        } catch (error) {
            console.error('加载群列表失败:', error);
            setError('无法加载群列表，请检查微信API连接');
            setAvailableGroups([]);
            setSyncStatuses([]);
        } finally {
            setLoadingGroups(false);
        }
    };

    // 对话框打开时加载群列表
    useEffect(() => {
        if (open) {
            loadAvailableGroups();
            // 设置默认时间范围为最近3天
            const preset = getTimeRangePresets()[1];
            setTimeRange({start: preset.start, end: preset.end});
            setSelectedGroups([]);
            setError(null);
        }
    }, [open]);

    // 处理群选择
    const handleGroupSelect = (groupName: string, checked: boolean) => {
        setSelectedGroups(prev =>
            checked
                ? [...prev, groupName]
                : prev.filter(name => name !== groupName)
        );
    };

    // 全选/取消全选
    const handleSelectAll = (checked: boolean) => {
        setSelectedGroups(checked ? availableGroups.map(g => g.name) : []);
    };

    // 应用时间范围预设
    const applyTimePreset = (preset: string) => {
        const presets = getTimeRangePresets();
        const selected = presets.find(p => p.label === preset);
        if (selected) {
            setTimeRange({start: selected.start, end: selected.end});
        }
    };

    // 提交同步任务
    const handleSubmit = async () => {
        if (selectedGroups.length === 0) {
            setError('请选择至少一个群');
            return;
        }

        if (!timeRange.start || !timeRange.end) {
            setError('请设置时间范围');
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            // 为每个选中的群创建同步任务
            const timeRangeString = `${timeRange.start}~${timeRange.end}`;

            for (const groupName of selectedGroups) {
                console.log(`开始同步群: ${groupName}, 时间范围: ${timeRangeString}`);

                // 启动向量化进程，直接使用 hook 的内部状态管理
                vectorization.startSyncForGroup(
                    groupName,
                    timeRangeString,
                    (progress) => {
                        // progress 回调现在主要用于日志，真正的状态更新由 hook 内部处理
                        console.log('同步进度:', progress);
                    },
                    (error) => {
                        console.error('同步错误:', error);
                    },
                    () => {
                        console.log(`群 ${groupName} 同步完成`);
                        onSyncCreated()
                    }
                ).catch((error) => {
                    console.error('启动同步失败:', error);
                });
            }

            // 任务启动成功后立即关闭对话框
            setIsLoading(false);
            onOpenChange(false);
            onSyncCreated(); // 刷新同步状态列表
        } catch (error) {
            console.error('创建同步任务失败:', error);
            setError(error instanceof Error ? error.message : '创建同步任务失败');
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh]">
                <DialogHeader>
                    <DialogTitle>新建数据同步</DialogTitle>
                    <DialogDescription>
                        选择需要同步的微信群和时间范围，系统将自动进行数据向量化处理
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    {/* 时间范围设置 */}
                    <div className="space-y-3">
                        <Label className="text-base font-medium flex items-center gap-2">
                            <Calendar className="w-4 h-4"/>
                            时间范围
                        </Label>

                        {/* 快速预设 */}
                        <div className="flex flex-wrap gap-2">
                            {getTimeRangePresets().map((preset) => (
                                <Button
                                    key={preset.label}
                                    variant="outline"
                                    size="sm"
                                    onClick={() => applyTimePreset(preset.label)}
                                    className="text-xs"
                                >
                                    {preset.label}
                                </Button>
                            ))}
                        </div>

                        {/* 自定义时间范围 */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="start-date" className="text-sm">开始日期</Label>
                                <Input
                                    id="start-date"
                                    type="date"
                                    value={timeRange.start}
                                    onChange={(e) => setTimeRange(prev => ({...prev, start: e.target.value}))}
                                />
                            </div>
                            <div>
                                <Label htmlFor="end-date" className="text-sm">结束日期</Label>
                                <Input
                                    id="end-date"
                                    type="date"
                                    value={timeRange.end}
                                    onChange={(e) => setTimeRange(prev => ({...prev, end: e.target.value}))}
                                />
                            </div>
                        </div>
                    </div>

                    {/* 群选择 */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-base font-medium flex items-center gap-2">
                                <Users className="w-4 h-4"/>
                                选择群 ({selectedGroups.length}/{availableGroups.length})
                            </Label>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="select-all"
                                    checked={selectedGroups.length === availableGroups.length && availableGroups.length > 0}
                                    onCheckedChange={handleSelectAll}
                                />
                                <Label htmlFor="select-all" className="text-sm">全选</Label>
                            </div>
                        </div>

                        {loadingGroups ? (
                            <div className="flex items-center justify-center py-8">
                                <Loader2 className="w-6 h-6 animate-spin mr-2"/>
                                <span>加载群列表中...</span>
                            </div>
                        ) : availableGroups.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <Users className="w-12 h-12 mx-auto mb-4 opacity-50"/>
                                {syncStatuses.length > 0 ? (
                                    <>
                                        <p>所有群都已同步</p>
                                        <p className="text-sm mt-1">当前没有可添加的新群</p>
                                    </>
                                ) : (
                                    <>
                                        <p>暂无可用群</p>
                                        <p className="text-sm mt-1">请检查微信API连接状态</p>
                                    </>
                                )}
                            </div>
                        ) : (
                            <ScrollArea className="h-[300px] border rounded-lg p-4">
                                <div className="space-y-3">
                                    {availableGroups.map((group, index) => (
                                        <div key={index}
                                             className="flex items-center space-x-3 p-2 rounded hover:bg-gray-50">
                                            <Checkbox
                                                id={`group-${index}`}
                                                checked={selectedGroups.includes(group.name)}
                                                onCheckedChange={(checked) => handleGroupSelect(group.name, checked as boolean)}
                                            />
                                            <div className="flex-1">
                                                <Label htmlFor={`group-${index}`}
                                                       className="font-medium cursor-pointer">
                                                    {group.nickName || group.name}
                                                </Label>
                                                <p className="text-xs text-muted-foreground">
                                                    {group.users.length} 成员 · {group.name}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        )}
                    </div>

                    {/* 错误提示 */}
                    {error && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4"/>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isLoading}
                    >
                        取消
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isLoading || selectedGroups.length === 0}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin"/>
                                创建中...
                            </>
                        ) : (
                            `开始同步 (${selectedGroups.length}个群)`
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}