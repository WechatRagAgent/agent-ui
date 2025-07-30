'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {useApp} from '@/contexts/app-context';
import {Button} from '@/components/ui/button';
import {Textarea} from '@/components/ui/textarea';
import {Badge} from '@/components/ui/badge';
import {ScrollArea} from '@/components/ui/scroll-area';
import {Avatar, AvatarFallback} from '@/components/ui/avatar';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';
import {Card, CardContent} from '@/components/ui/card';
import {Popover, PopoverContent, PopoverTrigger} from '@/components/ui/popover';
import {Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList} from '@/components/ui/command';
import {
    AtSign,
    Bot,
    Check,
    Copy,
    Database,
    Github,
    Loader2,
    Menu,
    MessageSquare,
    Send,
    Settings,
    User,
    Users,
    X
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {cn} from '@/lib/utils';
import {ChatContext, WeChatUser} from '@/lib/types';
import {Sidebar, SidebarInset, SidebarProvider} from '@/components/ui/sidebar';
import {ChatSidebar} from './chat-sidebar';
import {FaqPopover} from '@/components/help/faq-popover';

const AVAILABLE_MODELS = [
    {id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash', provider: 'Google'},
    {id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro', provider: 'Google'},
    {id: 'openai/gpt-4o-mini', name: 'GPT-4o-mini', provider: 'OpenAI'},
    {id: 'x-ai/grok-3-mini-beta', name: 'Grok 3 Mini Beta', provider: 'xAI'},
    {id: 'deepseek/deepseek-r1-0528', name: 'DeepSeek R1', provider: 'DeepSeek'},
];

export function ChatInterface() {
    const {
        setCurrentView,
        setSidebarOpen,
        uiState,
        chat,
        wechat,
        wechatServiceIsReady,
        vectorization,
        settingIsInitialized,
        settings
    } = useApp();
    const [input, setInput] = useState('');
    const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
    const [mentionedUsers, setMentionedUsers] = useState<WeChatUser[]>([]);
    const [showMentionSuggestions, setShowMentionSuggestions] = useState(false);
    const [mentionQuery, setMentionQuery] = useState('');
    const [syncStatus, setSyncStatus] = useState<any[]>([]);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        // Initialize chat model
        if (!chat.selectedModel) {
            chat.setSelectedModel(AVAILABLE_MODELS[0].id);
        }
    }, []);

    // Load chatrooms on mount and filter by sync status
    useEffect(() => {
        const loadAndFilterChatrooms = async () => {
            if (settingIsInitialized && wechatServiceIsReady) {
                // 首先加载聊天室
                await wechat.loadChatrooms();

                // 然后获取同步状态进行过滤
                const syncStatusData = await vectorization.getSyncStatus();
                setSyncStatus(syncStatusData);
            }
        };

        loadAndFilterChatrooms();
    }, [settingIsInitialized, wechatServiceIsReady]);

    // Auto-scroll to bottom when messages update
    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({
                top: scrollAreaRef.current.scrollHeight,
                behavior: 'smooth',
            });
        }
    }, [chat.messages]);

    // Get available users from selected groups
    const availableUsers = wechat.getUsersFromRooms(selectedGroups);

    // Filter chatrooms to only show synchronized groups
    const syncedChatrooms = wechat.chatrooms.filter(room => {
        // 如果还没有同步状态数据，显示所有群组
        if (syncStatus.length === 0) {
            return true;
        }
        // 检查群组是否已同步（根据群组名称或昵称匹配）
        return syncStatus.some(status =>
            status.talker === room.name ||
            status.talker === room.nickName ||
            (status.status === 'completed' && (status.talker === room.name || status.talker === room.nickName))
        );
    });

    // Handle @mention detection
    const handleInputChange = useCallback((value: string) => {
        setInput(value);

        // Check for @ mention
        const mentionMatch = value.match(/@(\w*)$/);
        if (mentionMatch) {
            setMentionQuery(mentionMatch[1]);
            setShowMentionSuggestions(true);
        } else {
            setShowMentionSuggestions(false);
            setMentionQuery('');
        }
    }, []);

    // Handle mention selection
    const handleMentionSelect = useCallback((user: WeChatUser) => {
        const newInput = input.replace(/@\w*$/, `@${user.displayName} `);
        setInput(newInput);
        setMentionedUsers(prev => {
            if (!prev.find(u => u.userName === user.userName)) {
                return [...prev, user];
            }
            return prev;
        });
        setShowMentionSuggestions(false);
        inputRef.current?.focus();
    }, [input]);

    // Filter users for mention suggestions
    const filteredUsers = availableUsers.filter(user =>
            user.displayName && user.displayName.trim() && (
                user.displayName.toLowerCase().includes(mentionQuery.toLowerCase()) ||
                user.userName.toLowerCase().includes(mentionQuery.toLowerCase())
            )
    ).slice(0, availableUsers.length);

    // Helper function to get display name for group
    const getGroupDisplayName = (groupName: string) => {
        const room = wechat.chatrooms.find(room => room.name === groupName);
        return room?.nickName || groupName;
    };

    // Handle message send
    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || chat.isLoading) return;

        const context: ChatContext = {
            selectedGroups,
            selectedMembers: mentionedUsers.map(u => u.userName),
        };

        try {
            await chat.sendMessage(input, context);
            setInput('');
            setMentionedUsers([]);
        } catch (error) {
            console.error('Failed to send message:', error);
        }
    };

    // Handle group selection
    const handleGroupToggle = (groupName: string, checked: boolean) => {
        setSelectedGroups(prev =>
            checked
                ? [...prev, groupName]
                : prev.filter(g => g !== groupName)
        );
    };

    // Remove mentioned user
    const removeMentionedUser = (userName: string) => {
        setMentionedUsers(prev => prev.filter(u => u.userName !== userName));
        // Also remove from input text
        const userToRemove = mentionedUsers.find(u => u.userName === userName);
        if (userToRemove) {
            const newInput = input.replace(new RegExp(`@${userToRemove.displayName}\\s*`, 'g'), '');
            setInput(newInput);
        }
    };

    return (
        <SidebarProvider open={uiState.sidebarOpen} onOpenChange={setSidebarOpen}>
            <Sidebar collapsible="offcanvas">
                <ChatSidebar/>
            </Sidebar>

            <SidebarInset>
                <div className="flex flex-1 flex-col bg-background">
                    {/* Header */}
                    <header
                        className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50 shrink-0">
                        <div className="w-full px-4 h-16 flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setSidebarOpen(!uiState.sidebarOpen)}
                                >
                                    <Menu className="w-4 h-4"/>
                                </Button>
                                <div className="flex items-center space-x-4">
                                    <div className="flex items-center space-x-2">
                                        <Select
                                            value={chat.selectedModel}
                                            onValueChange={(value) => chat.setSelectedModel(value)}
                                        >
                                            <SelectTrigger className="w-48">
                                                <SelectValue/>
                                            </SelectTrigger>
                                            <SelectContent>
                                                {AVAILABLE_MODELS.map((model) => (
                                                    <SelectItem key={model.id} value={model.id}>
                                                        <span className="font-medium">{model.name}</span>
                                                        <span
                                                            className="text-muted-foreground ml-2">({model.provider})</span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                            </div>

                            <div className="flex items-center space-x-2">
                                <FaqPopover/>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setCurrentView('sync')}
                                >
                                    <Database className="w-4 h-4 mr-2"/>
                                    数据同步
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setCurrentView('setup')}
                                >
                                    <Settings className="w-4 h-4 mr-2"/>
                                    设置
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => window.open('https://github.com/WechatRagAgent/agent-ui', '_blank')}
                                    title="GitHub 代码库"
                                >
                                    <Github className="w-4 h-4"/>
                                </Button>
                                <Badge variant="secondary">v{process.env.NEXT_PUBLIC_APP_VERSION}</Badge>
                            </div>
                        </div>
                    </header>

                    {/* Main Chat Area */}
                    <div className="flex flex-auto h-[200px] max-w-4xl mx-auto w-full">
                        {/* Chat Messages */}
                        <div className="flex-1 flex flex-col overflow-hidden">
                            {/* Messages */}
                            {chat.messages.length === 0 ? (
                                <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
                                    <MessageSquare className="w-12 h-12 text-muted-foreground mb-4"/>
                                    <h3 className="text-lg font-semibold mb-2">开始对话</h3>
                                    <p className="text-muted-foreground max-w-md">
                                        选择群组，@提及成员，向微信RAG机器人提问。
                                    </p>
                                </div>
                            ) : (
                                <ScrollArea className="flex-1 p-4 pb-4" ref={scrollAreaRef}>
                                    <div className="space-y-4">
                                        {chat.messages.map((message) => (
                                            <ChatMessage key={message.id} message={message}/>
                                        ))}
                                        {chat.isLoading && (
                                            <div className="flex items-center space-x-2 text-muted-foreground">
                                                <Loader2 className="w-4 h-4 animate-spin"/>
                                                <span>正在思考...</span>
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                            )}
                        </div>
                    </div>

                    {/* Bottom Area: Context Display + Input */}
                    <div
                        className="max-w-4xl mx-auto w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                        {/* Context Display */}
                        {(selectedGroups.length > 0 || mentionedUsers.length > 0) && (
                            <div className="border-t border-b bg-muted/20 p-3">
                                <div className="text-xs text-muted-foreground mb-2">当前上下文:</div>
                                <div className="flex flex-wrap gap-2">
                                    {selectedGroups.map((group) => (
                                        <Badge key={group} variant="outline" className="text-xs">
                                            <Users className="w-3 h-3 mr-1"/>
                                            {getGroupDisplayName(group)}
                                        </Badge>
                                    ))}
                                    {mentionedUsers.map((user) => (
                                        <Badge key={user.userName} variant="secondary" className="text-xs">
                                            <AtSign className="w-3 h-3 mr-1"/>
                                            {user.displayName}
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    e.preventDefault();
                                                    removeMentionedUser(user.userName);
                                                }}
                                                aria-label={`移除 ${user.displayName}`}
                                                className="group -mr-1 ml-1.5 flex h-5 w-5 items-center justify-center rounded-full transition-colors hover:bg-muted-foreground/20"
                                            >
                                                <X className="h-3.5 w-3.5 text-muted-foreground/70 transition-colors group-hover:text-foreground"/>
                                            </button>
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Unified Input Area */}
                        <div className="p-4 relative">
                            {/* Mention Suggestions */}
                            {showMentionSuggestions && filteredUsers.length > 0 && (
                                <Card className="absolute bottom-full mb-2 left-4 right-4 max-w-md z-10">
                                    <CardContent className="p-2">
                                        <div className="text-xs text-muted-foreground mb-2">选择成员:</div>
                                        <ScrollArea className="h-48">
                                            <div className="space-y-1">
                                                {filteredUsers.map((user) => (
                                                    <div
                                                        key={user.userName}
                                                        className="flex items-center space-x-2 p-2 rounded hover:bg-muted cursor-pointer"
                                                        onClick={() => handleMentionSelect(user)}
                                                    >
                                                        <Avatar className="w-6 h-6">
                                                            <AvatarFallback className="text-xs">
                                                                {user.displayName[0]}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <span className="text-sm">{user.displayName}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </ScrollArea>
                                    </CardContent>
                                </Card>
                            )}

                            <form onSubmit={handleSendMessage}>
                                {/* Unified Input Container */}
                                <div
                                    className="flex items-end w-full rounded-lg border bg-background p-2 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
                                    {/* Group Selection */}
                                    {syncedChatrooms.length > 0 && (
                                        <>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="mr-2 shrink-0"
                                                        disabled={wechat.isLoading}
                                                    >
                                                        <Users className="w-4 h-4"/>
                                                        {selectedGroups.length > 0 && (
                                                            <Badge variant="secondary" className="ml-2 text-xs">
                                                                {selectedGroups.length}
                                                            </Badge>
                                                        )}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-80 p-0">
                                                    <Command>
                                                        <CommandInput placeholder="搜索群组..."/>
                                                        <CommandList>
                                                            <CommandEmpty>未找到群组</CommandEmpty>
                                                            <CommandGroup>
                                                                {syncedChatrooms.map((room) => {
                                                                    const isSelected = selectedGroups.includes(room.name)
                                                                    return (
                                                                        <CommandItem
                                                                            key={room.name}
                                                                            onSelect={() => handleGroupToggle(room.name, !isSelected)}
                                                                            className="flex items-center space-x-2"
                                                                        >
                                                                            <Check
                                                                                className={cn(
                                                                                    "h-4 w-4",
                                                                                    isSelected ? "opacity-100" : "opacity-0"
                                                                                )}
                                                                            />
                                                                            <div className="flex-1 min-w-0">
                                                                                <div
                                                                                    className="font-medium truncate">{room.nickName}</div>
                                                                                <div
                                                                                    className="text-xs text-muted-foreground">
                                                                                    {room.users.length} 成员
                                                                                </div>
                                                                            </div>
                                                                        </CommandItem>
                                                                    )
                                                                })}
                                                            </CommandGroup>
                                                        </CommandList>
                                                    </Command>
                                                </PopoverContent>
                                            </Popover>
                                            <div className="w-px h-6 bg-border mx-2"/>
                                        </>
                                    )}

                                    {/* Text Input */}
                                    <Textarea
                                        ref={inputRef}
                                        value={input}
                                        onChange={(e) => handleInputChange(e.target.value)}
                                        placeholder="输入您的问题... (使用@提及成员)"
                                        disabled={chat.isLoading}
                                        className="w-full min-h-[24px] max-h-60 resize-none bg-transparent border-0 shadow-none focus-visible:ring-0 p-0"
                                        rows={1}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSendMessage(e);
                                            }
                                        }}
                                    />

                                    {/* Send Button */}
                                    <div className="flex items-center">
                                        <Button
                                            type="submit"
                                            size="icon"
                                            disabled={chat.isLoading || !input.trim()}
                                            className="shrink-0 ml-2"
                                        >
                                            <Send className="w-4 h-4"/>
                                            <span className="sr-only">发送消息</span>
                                        </Button>
                                    </div>
                                </div>

                                {/* Helper Text */}
                                <div className="flex items-center justify-between mt-2">
                                    <div className="text-xs text-muted-foreground">
                                        Shift+Enter 换行，Enter 发送
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}

interface ChatMessageProps {
    message: {
        id: string;
        role: 'user' | 'assistant';
        content: string;
        timestamp: Date;
        context?: ChatContext;
    };
}

function ChatMessage({message}: ChatMessageProps) {
    const {wechat} = useApp();
    const isUser = message.role === 'user';
    const [isCopied, setIsCopied] = useState(false);

    // 复制文本到剪贴板的处理函数
    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(message.content);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        } catch (error) {
            console.error('Failed to copy text:', error);
        }
    };

    // Helper function to get display name for group
    const getGroupDisplayName = (groupName: string) => {
        const room = wechat.chatrooms.find(room => room.name === groupName);
        return room?.nickName || groupName;
    };

    const getUserDisplayName = (groups: string[], userName: string) => {
        const user = wechat.chatrooms
            .filter(room => groups.includes(room.name))
            .flatMap(room => room.users)
            .find(user => user.userName === userName);
        return user?.displayName || userName;
    }

    return (
        <div className={cn('flex items-start space-x-3', isUser && 'flex-row-reverse space-x-reverse')}>
            <Avatar className="w-8 h-8">
                <AvatarFallback>
                    {isUser ? <User className="w-4 h-4"/> : <Bot className="w-4 h-4"/>}
                </AvatarFallback>
            </Avatar>

            <div className="flex-1 max-w-[90%]">
                <div
                    className={cn(
                        'rounded-lg p-4',
                        isUser
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                    )}
                >
                    <div className={cn(
                        "prose prose-sm max-w-none prose-enhanced",
                        isUser
                            ? "prose-invert"
                            : "dark:prose-invert prose-slate",
                        // 优化列表显示
                        "prose-ul:my-3 prose-ol:my-3",
                        "prose-li:my-1.5 prose-li:leading-relaxed",
                        // 优化段落间距
                        "prose-p:my-2 prose-p:leading-relaxed",
                        // 优化标题显示
                        "prose-headings:my-3 prose-headings:font-semibold",
                        // 优化代码块
                        "prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:bg-muted/50",
                        // 增强深色主题下的对比度
                        "dark:prose-li:text-muted-foreground/90",
                        "dark:prose-p:text-foreground/95"
                    )}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {message.content}
                        </ReactMarkdown>
                    </div>
                </div>

                {/* Context info */}
                {message.context && (message.context.selectedGroups.length > 0 || message.context.selectedMembers.length > 0) && (
                    <div className="mt-2 text-xs text-muted-foreground">
                        <div className="flex flex-wrap gap-1">
                            {message.context.selectedGroups.map((group) => (
                                <Badge key={group} variant="outline" className="text-xs">
                                    {getGroupDisplayName(group)}
                                </Badge>
                            ))}
                            {message.context.selectedMembers.map((member) => (
                                <Badge key={member} variant="secondary" className="text-xs">
                                    @{getUserDisplayName(message.context?.selectedGroups || [], member)}
                                </Badge>
                            ))}
                        </div>
                    </div>
                )}

                {/* 复制按钮 - 只在AI回复时显示 */}
                {!isUser && (
                    <div className="mt-2 flex items-center justify-between">
                        <div className="text-xs opacity-70">
                            {message.timestamp.toLocaleTimeString()}
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleCopy}
                            className="h-8 px-2 text-muted-foreground hover:text-foreground transition-colors group"
                        >
                            {isCopied ? (
                                <>
                                    <Check className="w-3 h-3 mr-1 text-green-600"/>
                                    <span className="text-xs">已复制</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="w-3 h-3 mr-1 group-hover:scale-110 transition-transform"/>
                                    <span className="text-xs">复制</span>
                                </>
                            )}
                        </Button>
                    </div>
                )}

                {/* 用户消息的时间戳 */}
                {isUser && (
                    <div className="text-xs opacity-70 mt-2">
                        {message.timestamp.toLocaleTimeString()}
                    </div>
                )}
            </div>
        </div>
    );
}