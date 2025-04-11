export interface GameLog {
    author: string | undefined;
    content: string;
    timestamp: string;
    eventType?: string;
    playersInvolved?: string[];
}
