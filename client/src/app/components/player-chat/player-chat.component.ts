import { CommonModule } from '@angular/common';
import { AfterViewChecked, ChangeDetectorRef, Component, ElementRef, inject, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { ChatService } from '@app/services/chat/chat.service';
import { GameLogManagerService } from '@app/services/game-log-manager/game-log-manager.service';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { MAX_VISIBLE_NOTIFICATIONS, TIME_PARTS_COUNT } from '@common/constants';
import { ActiveTab, ChatFilter } from '@common/enums';
import { GameLogEntry } from '@common/interfaces';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-player-chat',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './player-chat.component.html',
    styleUrl: './player-chat.component.scss',
})
export class PlayerChatComponent implements OnInit, OnDestroy, AfterViewChecked {
    @Input() gameSessionId: string | undefined = undefined;
    @Input() playerName: string | undefined = undefined;
    @ViewChild('chatContainer') private chatContainer!: ElementRef;

    messages: ChatMessage[];
    logEntries: GameLogEntry[];

    currentMessage: string;
    isGamePage: boolean;
    unreadMessageCount: number;

    tab = ActiveTab;
    activeTab: ActiveTab;

    filter = ChatFilter;
    currentFilter: ChatFilter;

    private _shouldScrollToBottom: boolean;
    private _lastMessageCount: number;

    private messagesSubscription: Subscription;
    private logsSubscription: Subscription;

    private chatService: ChatService;
    private gameLogService: GameLogService;
    private gameLogManager: GameLogManagerService;
    private cdr: ChangeDetectorRef;
    private router: Router;

    constructor() {
        this.chatService = inject(ChatService);
        this.gameLogService = inject(GameLogService);
        this.gameLogManager = inject(GameLogManagerService);
        this.cdr = inject(ChangeDetectorRef);
        this.router = inject(Router);

        this.messages = [];
        this.logEntries = [];
        this.currentMessage = '';
        this.unreadMessageCount = 0;
        this._lastMessageCount = 0;
        this._shouldScrollToBottom = true;
        this.activeTab = ActiveTab.CHAT;
        this.currentFilter = ChatFilter.ALL;
        this.isGamePage = this.router.url.includes('game');
    }

    get unreadBadgeText(): string {
        return this.unreadMessageCount > MAX_VISIBLE_NOTIFICATIONS ? `${MAX_VISIBLE_NOTIFICATIONS}+` : this.unreadMessageCount.toString();
    }

    ngOnInit(): void {
        this.messagesSubscription = this.chatService.messages.subscribe((messages) => {
            if (this.activeTab === ActiveTab.LOG && messages.length > this._lastMessageCount) {
                this.unreadMessageCount += messages.length - this._lastMessageCount;
            }

            this._lastMessageCount = messages.length;
            this.messages = messages;
            this._shouldScrollToBottom = true;
            this.cdr.detectChanges();
        });

        if (this.playerName) {
            this.gameLogService.setPlayerName(this.playerName);
            this.gameLogManager.setCurrentPlayerName(this.playerName);
        }

        this.logsSubscription = this.gameLogService.logs.subscribe((logs) => {
            this.logEntries = logs;
            this._shouldScrollToBottom = true;
            this.cdr.detectChanges();
        });

        this.setupChat();
    }

    ngAfterViewChecked(): void {
        if (this._shouldScrollToBottom && this.chatContainer) {
            this.scrollToBottom();
            this._shouldScrollToBottom = false;
        }
    }

    ngOnDestroy(): void {
        this.messagesSubscription?.unsubscribe();
        this.logsSubscription?.unsubscribe();

        const goingToGamePage = this.router.url.includes('game');
        if (!goingToGamePage) {
            this.chatService.leaveGameRoom();
        }
    }

    sendMessage(): void {
        if (this.currentMessage.trim()) {
            this.chatService.sendMessage(this.currentMessage);
            this.messages = [...this.messages];
            this._shouldScrollToBottom = true;
            this.cdr.detectChanges();
            this.currentMessage = '';
        }
    }

    onMessageInput(event: KeyboardEvent): void {
        if (event.key === 'Enter') {
            this.sendMessage();
        }
    }

    switchTab(tab: ActiveTab): void {
        this.activeTab = tab;
        this.gameLogService.setLogTabActive(tab === ActiveTab.LOG);
        if (tab === ActiveTab.CHAT) {
            this.unreadMessageCount = 0;
        }

        this._shouldScrollToBottom = true;
        this.cdr.detectChanges();
    }

    setFilter(filter: ChatFilter): void {
        this.currentFilter = filter;
        this.gameLogService.setFilter(filter);
        this._shouldScrollToBottom = true;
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
                this._shouldScrollToBottom = true;
                this.cdr.detectChanges();
                this.chatService.joinGameRoom(this.gameSessionId, this.playerName);
            }
        }
    }
}
