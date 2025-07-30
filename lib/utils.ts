import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 获取运行时配置
export async function getRuntimeConfig() {
  try {
    const response = await fetch('/api/config');
    if (!response.ok) throw new Error('Failed to fetch config');
    return await response.json();
  } catch (error) {
    console.error('Failed to get runtime config:', error);
    return {
      wechatApiUrl: '',
      backendApiUrl: '',
      openRouterApiKey: ''
    };
  }
}
