import {NextResponse} from 'next/server';

// 提供客户端可用的配置信息
export async function GET() {
    return NextResponse.json({
        wechatApiUrl: process.env.WECHAT_API_URL || '',
        backendApiUrl: process.env.BACKEND_API_URL || '',
        openRouterApiKey: process.env.OPENROUTER_API_KEY || '',
    });
}