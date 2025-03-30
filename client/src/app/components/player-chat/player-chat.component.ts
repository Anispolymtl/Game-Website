import { CommonModule } from '@angular/common';
import { AfterViewChecked, ChangeDetectorRef, Component, ElementRef, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { ChatService } from '@app/services/chat/chat.service';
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

    constructor(
        private chatService: ChatService,
        private cdr: ChangeDetectorRef,
    ) {}

    ngOnInit(): void {
        console.log(`PlayerChatComponent initialized with gameSessionId: ${this.gameSessionId}, playerName: ${this.playerName}`);

        // Ajouter un message de test pour vérifier l'affichage
        this.messages = [
            {
                author: 'Système',
                content: "Message de test - Si vous voyez ce message, l'affichage fonctionne correctement",
                timestamp: new Date().toLocaleTimeString(),
            },
        ];
        this.shouldScrollToBottom = true;
        this.cdr.detectChanges();

        if (this.gameSessionId && this.playerName) {
            this.chatService.joinGameRoom(this.gameSessionId, this.playerName);

            // S'abonner à ChatService.messages pour recevoir les nouveaux messages
            this.messagesSubscription = this.chatService.messages.subscribe((messages) => {
                console.log('PlayerChatComponent received messages from subscription:', messages);
                this.messages = messages;
                this.shouldScrollToBottom = true;
                // Forcer la mise à jour de la vue
                this.cdr.detectChanges();
            });
        } else {
            console.error('PlayerChatComponent: gameSessionId or playerName is missing');
        }
    }

    ngAfterViewChecked(): void {
        if (this.shouldScrollToBottom && this.chatContainer) {
            this.scrollToBottom();
            this.shouldScrollToBottom = false;
        }
    }

    ngOnDestroy(): void {
        console.log('PlayerChatComponent: unsubscribing and leaving game room');
        this.messagesSubscription?.unsubscribe();
        this.chatService.leaveGameRoom();
    }

    private scrollToBottom(): void {
        try {
            this.chatContainer.nativeElement.scrollTop = this.chatContainer.nativeElement.scrollHeight;
        } catch (err) {
            console.error('Error scrolling to bottom', err);
        }
    }

    sendMessage(): void {
        if (this.currentMessage.trim()) {
            console.log(`PlayerChatComponent: sending message: ${this.currentMessage}`);

            // Envoyer le message via le service
            this.chatService.sendMessage(this.currentMessage);

            // Ajouter aussi manuellement le message à la liste locale (solution temporaire)
            const newMessage: ChatMessage = {
                author: this.playerName,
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
}
