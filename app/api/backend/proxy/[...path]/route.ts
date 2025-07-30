import {NextRequest, NextResponse} from 'next/server'

// 构建目标URL的辅助函数
const buildUrl = async (request: NextRequest, params: Promise<{ path: string[] }>) => {
    const {searchParams} = new URL(request.url);
    const {path} = await params;
    const baseUrl = searchParams.get('baseUrl') || process.env.BACKEND_API_URL;
    searchParams.delete('baseUrl');
    return `${baseUrl}/${path.join('/')}?${searchParams.toString()}`;
}

// 统一的代理处理函数
async function proxyHandler(
    request: NextRequest,
    {params}: { params: Promise<{ path: string[] }> }
) {
    try {
        const url = await buildUrl(request, params);
        const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text();

        const response = await fetch(url, {
            method: request.method,
            headers: {
                'Content-Type': 'application/json',
            },
            body,
        });

        const data = await response.text();

        return new NextResponse(data, {
            status: response.status,
            headers: {
                'Content-Type': 'application/json',
            },
        });
    } catch (error) {
        return NextResponse.json(
            {error: 'Backend connection failed'},
            {status: 500}
        );
    }
}

// 导出所有HTTP方法，都使用同一个处理函数
export {
    proxyHandler as GET,
    proxyHandler as POST,
    proxyHandler as PUT,
    proxyHandler as DELETE,
}