import {NextRequest} from 'next/server';

// 配置常量
const BACKEND_TIMEOUT = 30000; // 30秒超时

export async function GET(request: NextRequest) {
    const {searchParams} = new URL(request.url);
    const baseUrl = searchParams.get('baseUrl') || process.env.BACKEND_API_URL;
    const talker = searchParams.get('talker');
    const time = searchParams.get('time');

    // 创建中止控制器
    const abortController = new AbortController();

    // 监听客户端断开连接
    request.signal?.addEventListener('abort', () => {
        console.log('SSE Proxy: Client disconnected, aborting backend request');
        abortController.abort();
    });
    const targetUrl = `${baseUrl}/api/vectorization/chatlog/stream?talker=${talker}&time=${time}`;

    console.log('SSE Proxy: Connecting to backend:', targetUrl);

    let backendResponse: Response;

    try {
        // 创建到后端的请求，带超时控制
        const timeoutSignal = AbortSignal.timeout(BACKEND_TIMEOUT);
        const combinedSignal = AbortSignal.any([abortController.signal, timeoutSignal]);

        backendResponse = await fetch(targetUrl, {
            method: 'GET',
            signal: combinedSignal,
            headers: {
                'Accept': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'User-Agent': 'WeChat-RAG-Proxy/1.0',
            },
        });

        if (!backendResponse.ok) {
            console.error('SSE Proxy: Backend response not ok:', backendResponse.status, backendResponse.statusText);
            return new Response(
                JSON.stringify({
                    error: 'Backend error',
                    status: backendResponse.status,
                    message: backendResponse.statusText
                }),
                {
                    status: backendResponse.status,
                    headers: {'Content-Type': 'application/json'}
                }
            );
        }

        if (!backendResponse.body) {
            console.error('SSE Proxy: No response body from backend');
            return new Response(
                JSON.stringify({error: 'No response body from backend'}),
                {
                    status: 502,
                    headers: {'Content-Type': 'application/json'}
                }
            );
        }

        console.log('SSE Proxy: Successfully connected to backend, streaming response...');

    } catch (error) {
        if (error instanceof Error) {
            if (error.name === 'AbortError') {
                console.log('SSE Proxy: Request aborted');
                return new Response('Request aborted', {status: 499});
            }
            if (error.name === 'TimeoutError') {
                console.error('SSE Proxy: Backend timeout');
                return new Response(
                    JSON.stringify({error: 'Backend timeout'}),
                    {
                        status: 504,
                        headers: {'Content-Type': 'application/json'}
                    }
                );
            }
        }

        console.error('SSE Proxy: Connection error:', error);
        return new Response(
            JSON.stringify({
                error: 'Connection error',
                message: error instanceof Error ? error.message : 'Unknown error'
            }),
            {
                status: 502,
                headers: {'Content-Type': 'application/json'}
            }
        );
    }

    // 创建可读流来转发和增强SSE数据
    const readable = new ReadableStream({
        async start(controller) {
            const reader = backendResponse.body?.getReader();
            const decoder = new TextDecoder();
            const encoder = new TextEncoder();

            if (!reader) {
                controller.error(new Error('No readable stream from backend'));
                return;
            }

            try {
                while (true) {
                    const {done, value} = await reader.read();

                    if (done) {
                        break;
                    }

                    // 解码并转发数据
                    const chunk = decoder.decode(value, {stream: true});
                    // 将数据作为Uint8Array传递给控制器
                    controller.enqueue(new TextEncoder().encode(chunk));
                }
            } catch (error) {
                console.error('SSE Proxy: Stream error:', error);
                controller.error(error);
            } finally {
                reader.releaseLock();
                controller.close();
            }
        },

        cancel(reason) {
            console.log('SSE Proxy: Stream cancelled by client:', reason);
            abortController.abort();
        }
    });

    // 返回SSE响应
    return new Response(readable, {
        status: 200,
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache, no-transform',
            'Connection': 'keep-alive',
            'Access-Control-Allow-Origin': '*', // 允许所有来源
            'Access-Control-Allow-Headers': 'Cache-Control',
            'Access-Control-Allow-Methods': 'GET',
            'X-Accel-Buffering': 'no', // 禁用Nginx缓冲
            'X-Content-Type-Options': 'nosniff', // 安全头
        },
    });
}

// 处理OPTIONS请求（CORS预检）
export async function OPTIONS() {
    return new Response(null, {
        status: 200,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Cache-Control',
            'Access-Control-Max-Age': '86400', // 24小时缓存预检结果
        },
    });
}