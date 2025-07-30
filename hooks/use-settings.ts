'use client';

import {useCallback, useEffect, useState} from 'react';
import {AppSettings} from '@/lib/types';

const STORAGE_KEY = 'wechat-rag-settings';

// 获取默认设置
const getDefaultSettings = async (): Promise<AppSettings> => {
    const response = await fetch('/api/config');
    const config = await response.json();
    return {
        wechatApiUrl: config.wechatApiUrl || '',
        backendApiUrl: config.backendApiUrl || '',
        openRouterApiKey: config.openRouterApiKey || ''
    };
};

export function useSettings() {
    const [settings, setSettings] = useState<AppSettings>({
        wechatApiUrl: '',
        backendApiUrl: '',
        openRouterApiKey: ''
    });
    const [isInitialized, setIsInitialized] = useState(false);

    // Load settings from localStorage and runtime config on mount
    useEffect(() => {
        const loadSettings = async () => {
            try {
                // 首先获取运行时默认配置
                const defaultSettings = await getDefaultSettings();

                // 然后尝试从localStorage读取设置
                const stored = localStorage.getItem(STORAGE_KEY);
                if (stored) {
                    const parsedSettings = JSON.parse(stored);
                    // 基本验证确保加载的对象具有必需的结构
                    if (parsedSettings.backendApiUrl !== undefined) {
                        // 合并默认设置以确保新字段存在，localStorage优先
                        setSettings({...defaultSettings, ...parsedSettings});
                        setIsInitialized(true);
                        return;
                    }
                }
                // 如果没有存储的设置，使用默认配置
                setSettings(defaultSettings);
            } catch (e) {
                console.error('Failed to parse saved settings', e);
                // 清除损坏的数据
                localStorage.removeItem(STORAGE_KEY);
            }
            setIsInitialized(true);
        };
        loadSettings();
    }, []);

    // Save settings to localStorage
    const saveSettings = useCallback((newSettings: AppSettings) => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(newSettings));
            setSettings(newSettings);
        } catch (error) {
            console.error('Failed to save settings:', error);
            throw new Error('Failed to save settings');
        }
    }, []);

    // Update specific setting
    const updateSetting = useCallback(<K extends keyof AppSettings>(
        key: K,
        value: AppSettings[K]
    ) => {
        const newSettings = {...settings, [key]: value};
        saveSettings(newSettings);
    }, [settings, saveSettings]);

    // Check if setup is complete
    const isSetupComplete = useCallback(() => {
        return !!(
            settings.wechatApiUrl &&
            settings.backendApiUrl &&
            settings.openRouterApiKey
        );
    }, [settings]);


    return {
        settings,
        isInitialized,
        saveSettings,
        updateSetting,
        isSetupComplete
    };
}