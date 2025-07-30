'use client'

import {Loader2} from "lucide-react";
import {useEffect} from "react";
import {useApp} from "@/contexts/app-context";
import {useSettings} from "@/hooks/use-settings";

export function DefaultView() {
    const {setCurrentView} = useApp();
    const settingsHook = useSettings();

    useEffect(() => {
        if (settingsHook.isInitialized) {
            const isComplete = settingsHook.isSetupComplete();
            setCurrentView(isComplete ? 'chat' : 'setup')
        }
    }, [settingsHook.isInitialized, settingsHook.isSetupComplete]);
    return (
        <div className="min-h-screen flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin"/>
        </div>
    );
}