/**
 * Simple event dispatcher with pause and resume.
 *
 */
export declare class EventDispatcher {
    private _listeners;
    private _isEventPaused;
    listen(type: string, listener: Function): void;
    addListener(type: string, listener: Function): void;
    hasListener(type: string, listener: Function): boolean;
    removeListener(type: string, listener: Function): void;
    dispatch(eventName: string, eventData?: Record<string, any>): void;
    pauseListener(): void;
    resumeListener(): void;
}
