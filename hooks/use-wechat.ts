'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {AppSettings, WeChatChatroom, WeChatUser} from '@/lib/types';
import {WeChatService} from '@/lib/api/wechat';

export function useWeChat(settings: AppSettings) {
    const [chatrooms, setChatrooms] = useState<WeChatChatroom[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isServiceReady, setIsServiceReady] = useState(false);
    const serviceRef = useRef<WeChatService | null>(null);

    useEffect(() => {
        if (settings.wechatApiUrl) {
            serviceRef.current = new WeChatService(settings.wechatApiUrl);
            setIsServiceReady(true);
        } else {
            serviceRef.current = null;
            setIsServiceReady(false);
        }
    }, [settings.wechatApiUrl]);

    const loadChatrooms = useCallback(async (keyword?: string) => {
        if (!serviceRef.current) {
            const error = new Error('WeChat service not initialized');
            console.error(error);
            return;
        }

        setIsLoading(true);
        try {
            const rooms = await serviceRef.current.getChatrooms(keyword);
            setChatrooms(rooms);
        } catch (error) {
            const err = error instanceof Error ? error : new Error('Failed to load chatrooms');
        } finally {
            setIsLoading(false);
        }
    }, [serviceRef.current]);


    const searchChatrooms = useCallback(async (keyword: string) => {
        return loadChatrooms(keyword);
    }, [loadChatrooms]);

    const getAllUsers = useCallback((): WeChatUser[] => {
        const userMap = new Map<string, WeChatUser>();

        chatrooms.forEach(room => {
            room.users.forEach(user => {
                if (!userMap.has(user.userName)) {
                    userMap.set(user.userName, user);
                }
            });
        });

        return Array.from(userMap.values());
    }, [chatrooms]);

    const getUsersFromRooms = useCallback((roomNames: string[]): WeChatUser[] => {
        const userMap = new Map<string, WeChatUser>();

        chatrooms
            .filter(room => roomNames.includes(room.name) || roomNames.includes(room.nickName))
            .forEach(room => {
                room.users.forEach(user => {
                    if (!userMap.has(user.userName)) {
                        userMap.set(user.userName, user);
                    }
                });
            });
        return Array.from(userMap.values());
    }, [chatrooms]);

    // Filter chatrooms by criteria
    const filterChatrooms = useCallback((
        criteria: {
            hasUsers?: boolean;
            minUsers?: number;
            keyword?: string;
        }
    ) => {
        return chatrooms.filter(room => {
            if (criteria.hasUsers && room.users.length === 0) return false;
            if (criteria.minUsers && room.users.length < criteria.minUsers) return false;
            if (criteria.keyword) {
                const keyword = criteria.keyword.toLowerCase();
                return (
                    room.nickName.toLowerCase().includes(keyword) ||
                    room.name.toLowerCase().includes(keyword) ||
                    room.users.some(user =>
                        user.displayName.toLowerCase().includes(keyword) ||
                        user.userName.toLowerCase().includes(keyword)
                    )
                );
            }
            return true;
        });
    }, [chatrooms]);

    // Get chatrooms (alias for loadChatrooms for consistency)
    const getChatrooms = useCallback(async (keyword?: string) => {
        await loadChatrooms(keyword);
        return chatrooms;
    }, [loadChatrooms, chatrooms]);

    return {
        chatrooms,
        isLoading,
        isServiceReady,
        loadChatrooms,
        searchChatrooms,
        getAllUsers,
        getUsersFromRooms,
        filterChatrooms,
        getChatrooms,
    };
}