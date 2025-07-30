'use client';

import {useEffect, useState} from 'react';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Label} from '@/components/ui/label';
import {Alert, AlertDescription} from '@/components/ui/alert';
import {AlertTriangle, ArrowRight, Eye, EyeOff, Globe, Key, Zap} from 'lucide-react';
import {AppSettings} from '@/lib/types';

interface SimplifiedSetupProps {
    settings: AppSettings;
    onSettingsChange: (settings: AppSettings) => void;
    onComplete: () => void;
}

export function SimplifiedSetup({settings, onSettingsChange, onComplete}: SimplifiedSetupProps) {
    const [backendApiUrl, setBackendApiUrl] = useState<string>('');
    const [wechatApiUrl, setWechatApiUrl] = useState<string>('');
    const [openRouterApiKey, setOpenRouterApiKey] = useState<string>('');
    const [showApiKey, setShowApiKey] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        setBackendApiUrl(settings.backendApiUrl);
        setWechatApiUrl(settings.wechatApiUrl);
        setOpenRouterApiKey(settings.openRouterApiKey);
    }, [settings.wechatApiUrl, settings.backendApiUrl, settings.openRouterApiKey]);

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!backendApiUrl) {
            newErrors.backendApiUrl = 'Backend API URL is required';
        } else if (!backendApiUrl.startsWith('http')) {
            newErrors.backendApiUrl = 'API URL must start with http:// or https://';
        }

        if (!wechatApiUrl) {
            newErrors.wechatApiUrl = 'WeChat API URL is required';
        } else if (!wechatApiUrl.startsWith('http')) {
            newErrors.wechatApiUrl = 'API URL must start with http:// or https://';
        }

        if (!openRouterApiKey) {
            newErrors.openRouterApiKey = 'OpenRouter API Key is required';
        } else if (openRouterApiKey.length < 10) {
            newErrors.openRouterApiKey = 'Invalid API key format';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = () => {
        if (validateForm()) {
            const newSettings: AppSettings = {
                backendApiUrl: backendApiUrl,
                wechatApiUrl: wechatApiUrl,
                openRouterApiKey: openRouterApiKey,
            }
            onSettingsChange({
                ...settings,
                ...newSettings,
            });
            onComplete();
        }
    };

    const canProceed = !!(backendApiUrl && wechatApiUrl && openRouterApiKey);
    return (
        <div
            className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
            <Card className="w-full max-w-4xl mx-auto">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold">微信RAG聊天机器人配置</CardTitle>
                    <CardDescription>
                        配置API端点和密钥以开始使用
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-6">
                    {/* Backend API URL */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center">
                                <Zap className="w-4 h-4 mr-2"/>
                                后端服务API
                            </CardTitle>
                            <CardDescription>
                                RAG聊天机器人的后端服务地址
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <Label htmlFor="backend-url">API地址</Label>
                                <Input
                                    id="backend-url"
                                    value={backendApiUrl}
                                    onChange={(e) => setBackendApiUrl(e.target.value)}
                                    placeholder="http://127.0.0.1:8080"
                                    className={errors.backendApiUrl ? 'border-red-500' : ''}
                                />
                                {errors.backendApiUrl && (
                                    <p className="text-sm text-red-500">{errors.backendApiUrl}</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* WeChat API URL */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center">
                                <Globe className="w-4 h-4 mr-2"/>
                                微信API服务
                            </CardTitle>
                            <CardDescription>
                                用于获取微信聊天数据的API服务地址
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <Label htmlFor="wechat-url">API地址</Label>
                                <Input
                                    id="wechat-url"
                                    value={wechatApiUrl}
                                    onChange={(e) => setWechatApiUrl(e.target.value)}
                                    placeholder="http://127.0.0.1:5030"
                                    className={errors.wechatApiUrl ? 'border-red-500' : ''}
                                />
                                {errors.wechatApiUrl && (
                                    <p className="text-sm text-red-500">{errors.wechatApiUrl}</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* OpenRouter API Key */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center">
                                <Key className="w-4 h-4 mr-2"/>
                                OpenRouter API密钥
                            </CardTitle>
                            <CardDescription>
                                用于访问各种AI模型的API密钥
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <Label htmlFor="api-key">API密钥</Label>
                                    <div className="relative">
                                        <Input
                                            id="api-key"
                                            type={showApiKey ? 'text' : 'password'}
                                            value={openRouterApiKey}
                                            onChange={(e) => setOpenRouterApiKey(e.target.value)}
                                            placeholder={"sk-or-v1-..."}
                                            className={`pr-10 ${errors.openRouterApiKey ? 'border-red-500' : ''}`}
                                        />
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="absolute right-0 top-0 h-full px-3"
                                            onClick={() => setShowApiKey(!showApiKey)}
                                        >
                                            {showApiKey ? (
                                                <EyeOff className="w-4 h-4"/>
                                            ) : (
                                                <Eye className="w-4 h-4"/>
                                            )}
                                        </Button>
                                    </div>
                                    {errors.openRouterApiKey && (
                                        <p className="text-sm text-red-500">{errors.openRouterApiKey}</p>
                                    )}
                                </div>

                                <Alert>
                                    <Key className="h-4 w-4"/>
                                    <AlertDescription className="text-sm">
                                        您可以在{' '}
                                        <a
                                            href="https://openrouter.ai/keys"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:underline"
                                        >
                                            OpenRouter官网
                                        </a>
                                        {' '}获取API密钥。密钥将安全存储在本地浏览器中。
                                    </AlertDescription>
                                </Alert>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Data Sync Notice */}
                    <Alert>
                        <ArrowRight className="h-4 w-4"/>
                        <AlertDescription>
                            <strong>下一步：</strong> 配置完成后，您需要前往数据同步页面来同步微信聊天记录，然后就可以开始与AI聊天了。
                        </AlertDescription>
                    </Alert>

                    {/* Validation Warning */}
                    {!canProceed && (
                        <Alert>
                            <AlertTriangle className="h-4 w-4"/>
                            <AlertDescription>
                                请完整填写所有必填项目后继续。
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Complete Button */}
                    <div className="flex justify-end pt-6 border-t">
                        <Button
                            onClick={handleSave}
                            disabled={!canProceed}
                            className="px-8"
                        >
                            完成配置
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}