'use client';

import {useState} from 'react';
import {useApp} from '@/contexts/app-context';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {
    SidebarContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuButton,
    SidebarMenuItem
} from '@/components/ui/sidebar';
import {Bot, Clock, MessageSquare, Plus, Search, Trash2} from 'lucide-react';

export function ChatSidebar() {
    const {
        conversations,
        loadConversation,
        deleteConversation,
        chat
    } = useApp();

    const [searchTerm, setSearchTerm] = useState('');

    // Handle conversation click
    const handleConversationClick = (conversationId: string) => {
        loadConversation(conversationId);
    };

    // Handle new chat
    const handleNewChat = () => {
        chat.clearConversation();
    };

    // Handle delete conversation
    const handleDeleteConversation = (conversationId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (confirm('确定要删除这个对话吗？')) {
            deleteConversation(conversationId);
        }
    };

    // Filter and get recent conversations
    const filteredConversations = conversations
        .filter(conversation =>
            !searchTerm.trim() ||
            conversation.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            conversation.messages.some(message =>
                message.content.toLowerCase().includes(searchTerm.toLowerCase())
            )
        )
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 20); // 显示更多结果以便搜索

    return (
        <>
            <SidebarHeader className="border-b">
                <div className="flex items-center space-x-2 px-2 py-2">
                    <Bot className="w-5 h-5"/>
                    <h2 className="font-semibold">微信RAG机器人</h2>
                </div>
            </SidebarHeader>

            <SidebarContent>
                {/* 新建对话按钮 */}
                <div className="px-2 mt-3 mb-3">
                    <Button
                        onClick={handleNewChat}
                        className="w-full h-10 justify-start gap-3 bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                        <Plus className="w-4 h-4"/>
                        新建对话
                    </Button>
                </div>

                {/* 搜索框 */}
                <div className="relative mb-3 px-2">
                    <Search
                        className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-3 h-3"/>
                    <Input
                        placeholder="搜索对话..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-8 h-8 text-sm border-gray-200 dark:border-gray-800"
                    />
                </div>

                {/* 最近对话 */}
                <div className="p-2">
                    <div className="text-xs font-medium text-muted-foreground mb-2 px-2">
                        最近对话
                    </div>

                    {filteredConversations.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50"/>
                            <p className="text-sm">
                                {conversations.length === 0 ? '暂无对话历史' :
                                    searchTerm.trim() ? '未找到匹配的对话' : '暂无对话历史'}
                            </p>
                        </div>
                    ) : (
                        <SidebarMenu>
                            {filteredConversations.map((conversation) => (
                                <SidebarMenuItem key={conversation.id} className="group">
                                    <SidebarMenuButton
                                        onClick={() => handleConversationClick(conversation.id)}
                                        className="w-full justify-start py-3 h-auto pr-16"
                                        size="lg"
                                    >
                                        <div className="flex-1 min-w-0 space-y-1">
                                            <div className="font-medium text-sm truncate">
                                                {conversation.title || '未命名对话'}
                                            </div>
                                            <div className="flex items-center text-xs text-muted-foreground">
                                                <Clock className="w-3 h-3 mr-1"/>
                                                <span>{new Date(conversation.updatedAt).toLocaleDateString('zh-CN', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                                    </span>
                                            </div>
                                        </div>
                                    </SidebarMenuButton>

                                    <SidebarMenuAction
                                        onClick={(e) => handleDeleteConversation(conversation.id, e)}
                                        showOnHover={true}
                                        className="!top-[50%] -translate-y-1/2"
                                    >
                                        <Trash2 className="w-4 h-4 text-destructive"/>
                                    </SidebarMenuAction>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    )}
                </div>
            </SidebarContent>
        </>
    );
}