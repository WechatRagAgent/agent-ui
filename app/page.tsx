'use client';

import {useApp} from '@/contexts/app-context';
import {SimplifiedSetup} from '@/components/setup/simplified-setup';
import {ChatInterface} from '@/components/chat/chat-interface';
import {SyncView} from '@/components/sync/sync-view';
import {DefaultView} from "@/components/default/default-view";

export default function Home() {
    const {uiState, settings, updateSettings, setCurrentView} = useApp();
    // Render current view
    switch (uiState.currentView) {
        case 'default':
            return <DefaultView/>;

        case 'setup':
            return (
                <SimplifiedSetup
                    settings={settings}
                    onSettingsChange={updateSettings}
                    onComplete={() => setCurrentView('chat')}
                />
            );

        case 'chat':
            return <ChatInterface/>;

        case 'sync':
            return <SyncView/>;

        default:
            return (
                <div className="min-h-screen flex items-center justify-center">
                    <p>Unknown view: {uiState.currentView}</p>
                </div>
            );
    }
}