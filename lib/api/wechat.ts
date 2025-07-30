import {ApiClient} from './base';
import {WeChat, WeChatApiResponse, WeChatChatroom} from '@/lib/types';

export class WeChatService extends ApiClient {
    constructor(baseUrl: string) {
        super(baseUrl);
    }

    // Get recent sessions list
    async getSessions(): Promise<WeChat['session']> {
        const response = await this.get<WeChatApiResponse<WeChat['session'][0]>>(`/api/wechat/proxy/api/v1/session?baseUrl=${this.baseUrl}&format=json`);
        return response.items;
    }

    // Get chatroom list with optional search
    async getChatrooms(keyword?: string): Promise<WeChatChatroom[]> {
        let endpoint = `/api/wechat/proxy/api/v1/chatroom?baseUrl=${this.baseUrl}&format=json`;
        if (keyword) {
            endpoint += `&keyword=${encodeURIComponent(keyword)}`;
        }

        const response = await this.get<WeChatApiResponse<WeChatChatroom>>(endpoint);
        return response.items;
    }
}