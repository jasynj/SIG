/// <reference types="vite/client" />

declare global {
    interface Window {
        aiSdk?: Record<string, any>;
        ywConfig?: Record<string, any>;
        ywSdk?: Record<string, any>;
    }
}

export { };