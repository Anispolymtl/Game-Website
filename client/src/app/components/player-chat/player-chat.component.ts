import { CommonModule } from '@angular/common';
import { AfterViewChecked, ChangeDetectorRef, Component, ElementRef, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { ChatService } from '@app/services/chat/chat.service';
// import { PlayerService } from '@app/services/player/player.service';
import { Subscription } from 'rxjs';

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
    currentMessage = '';
    private messagesSubscription?: Subscription;
    private shouldScrollToBottom = true;
    private isGamePage = window.location.href.includes('game');

    constructor(
        private chatService: ChatService,
        private cdr: ChangeDetectorRef,
    ) {}

    ngOnInit(): void {
        console.log(`PlayerChatComponent initialized with gameSessionId: ${this.gameSessionId}, playerName: ${this.playerName}`);
        // Abonnement aux messages
        this.messagesSubscription = this.chatService.messages.subscribe((messages) => {
            console.log('PlayerChatComponent received messages from subscription:', messages);
            this.messages = messages;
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
        console.log('PlayerChatComponent: unsubscribing');
        this.messagesSubscription?.unsubscribe();

        const goingToGamePage = window.location.href.includes('game') || window.location.pathname.includes('game');
        if (!goingToGamePage) {
            this.chatService.leaveGameRoom();
        }
    }

    sendMessage(): void {
        if (this.currentMessage.trim()) {
            console.log(`PlayerChatComponent: sending message: ${this.currentMessage}`);

            // Envoyer le message via le service
            this.chatService.sendMessage(this.currentMessage);

            // Ajouter aussi manuellement le message à la liste locale (solution temporaire)
            const newMessage: ChatMessage = {
                author: this.playerName || 'Moi',
                content: this.currentMessage.trim(),
                timestamp: new Date().toLocaleTimeString(),
            };
            this.messages = [...this.messages, newMessage];
            console.log('Messages after local add:', this.messages);
            this.shouldScrollToBottom = true;
            this.cdr.detectChanges();

            // Effacer le champ de saisie
            this.currentMessage = '';
        }
    }

    onMessageInput(event: KeyboardEvent): void {
        if (event.key === 'Enter') {
            this.sendMessage();
        }
    }

    private scrollToBottom(): void {
        try {
            this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
        } catch (err) {
            console.error('Error scrolling to bottom', err);
        }
    }
    private setupChat(): void {
        if (this.gameSessionId && this.playerName) {
            if (!this.isGamePage) {
                this.shouldScrollToBottom = true;
                this.cdr.detectChanges();
                this.chatService.joinGameRoom(this.gameSessionId, this.playerName);
            }
        } else {
            console.error('PlayerChatComponent: gameSessionId or playerName is missing');
        }
    }
}
