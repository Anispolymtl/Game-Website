import { CommonModule } from '@angular/common';
import { AfterViewChecked, ChangeDetectorRef, Component, ElementRef, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { ChatService } from '@app/services/chat/chat.service';
import { GameLogManagerService } from '@app/services/game-log-manager/game-log-manager.service';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { GameLogEntry } from '@common/interfaces';
import { Subscription } from 'rxjs';

const TIME_PARTS_COUNT = 3;
const MAX_VISIBLE_NOTIFICATIONS = 9;

@Component({
    selector: 'app-player-chat',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './player-chat.component.html',
    styleUrl: './player-chat.component.scss',
})
export class PlayerChatComponent implements OnInit, OnDestroy, AfterViewChecked {
    @Input() gameSessionId!: string | undefined;
    @Input() playerName!: string | undefined;
    @ViewChild('chatContainer') private chatContainer!: ElementRef;

    messages: ChatMessage[] = [];
    logEntries: GameLogEntry[] = [];
    currentMessage = '';
    activeTab: 'chat' | 'log' = 'chat';
    isGamePage = window.location.href.includes('game');
    currentFilter: 'all' | 'player' = 'all';
    unreadMessageCount = 0;

    private messagesSubscription?: Subscription;
    private logsSubscription?: Subscription;
    private shouldScrollToBottom = true;
    private lastMessageCount = 0;

    constructor(
        private chatService: ChatService,
        private gameLogService: GameLogService,
        private gameLogManager: GameLogManagerService,
        private cdr: ChangeDetectorRef,
    ) {}

    get unreadBadgeText(): string {
        return this.unreadMessageCount > MAX_VISIBLE_NOTIFICATIONS ? `${MAX_VISIBLE_NOTIFICATIONS}+` : this.unreadMessageCount.toString();
    }

    ngOnInit(): void {
        this.messagesSubscription = this.chatService.messages.subscribe((messages) => {
            if (this.activeTab === 'log' && messages.length > this.lastMessageCount) {
                this.unreadMessageCount += messages.length - this.lastMessageCount;
            }

            this.lastMessageCount = messages.length;
            this.messages = messages;
            this.shouldScrollToBottom = true;
            this.cdr.detectChanges();
        });

        if (this.playerName) {
            this.gameLogService.setPlayerName(this.playerName);
            this.gameLogManager.setCurrentPlayerName(this.playerName);
        }

        this.logsSubscription = this.gameLogService.logs.subscribe((logs) => {
            this.logEntries = logs;
            this.shouldScrollToBottom = true;
            this.cdr.detectChanges();
        });

        this.setupChat();
    }

    ngAfterViewChecked(): void {
        if (this.shouldScrollToBottom && this.chatContainer) {
            this.scrollToBottom();
            this.shouldScrollToBottom = false;
        }
    }

    ngOnDestroy(): void {
        this.messagesSubscription?.unsubscribe();
        this.logsSubscription?.unsubscribe();

        const goingToGamePage = window.location.href.includes('game') || window.location.pathname.includes('game');
        if (!goingToGamePage) {
            this.chatService.leaveGameRoom();
        }
    }

    sendMessage(): void {
        if (this.currentMessage.trim()) {
            this.chatService.sendMessage(this.currentMessage);
            this.messages = [...this.messages];
            this.shouldScrollToBottom = true;
            this.cdr.detectChanges();
            this.currentMessage = '';
        }
    }

    onMessageInput(event: KeyboardEvent): void {
        if (event.key === 'Enter') {
            this.sendMessage();
        }
    }

    switchTab(tab: 'chat' | 'log'): void {
        this.activeTab = tab;
        this.gameLogService.setLogTabActive(tab === 'log');
        if (tab === 'chat') {
            this.unreadMessageCount = 0;
        }

        this.shouldScrollToBottom = true;
        this.cdr.detectChanges();
    }

    setFilter(filter: 'all' | 'player'): void {
        this.currentFilter = filter;
        this.gameLogService.setFilter(filter);
        this.shouldScrollToBottom = true;
        this.cdr.detectChanges();
    }

    formatLogTimestamp(timestamp: string | undefined): string {
        if (!timestamp) {
            return new Date().toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
            });
        }
        const parts = timestamp.split(':');
        if (parts.length === TIME_PARTS_COUNT) {
            return timestamp;
        }
        return new Date().toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        });
    }

    private scrollToBottom(): void {
        this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
    }

    private setupChat(): void {
        if (this.gameSessionId && this.playerName) {
            if (!this.isGamePage) {
                this.shouldScrollToBottom = true;
                this.cdr.detectChanges();
                this.chatService.joinGameRoom(this.gameSessionId, this.playerName);
            }
        }
    }
}
