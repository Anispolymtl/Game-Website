import { CommonModule } from '@angular/common';
import { AfterViewChecked, ChangeDetectorRef, Component, ElementRef, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { ChatService } from '@app/services/chat/chat.service';
import { PlayerService } from '@app/services/player/player.service';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-player-chat',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './player-chat.component.html',
    styleUrl: './player-chat.component.scss',
})
export class PlayerChatComponent implements OnInit, OnDestroy, AfterViewChecked {
    @Input() gameSessionId?: string;
    @Input() playerName?: string;
    @ViewChild('chatContainer') private chatContainer!: ElementRef;

    messages: ChatMessage[] = [];
    currentMessage = '';
    private messagesSubscription?: Subscription;
    private playerSubscription?: Subscription;
    private shouldScrollToBottom = true;

    // Détecte si nous sommes sur la page de jeu
    private isGamePage = window.location.href.includes('game-page');

    constructor(
        private chatService: ChatService,
        private playerService: PlayerService,
        private cdr: ChangeDetectorRef,
    ) {}

    ngOnInit(): void {
        console.log(`PlayerChatComponent initialized with gameSessionId: ${this.gameSessionId}, playerName: ${this.playerName}`);

        // Si les propriétés ne sont pas passées en input, on les récupère du service
        if (!this.gameSessionId || !this.playerName) {
            const currentPlayer = this.playerService.getPlayer;
            this.playerName = currentPlayer?.name;
            this.gameSessionId = currentPlayer?.roomId;

            // S'abonner aux changements du joueur courant pour mettre à jour les propriétés si elles changent
            this.playerSubscription = this.playerService.currentPlayer$.subscribe((player) => {
                const oldName = this.playerName;
                const oldRoomId = this.gameSessionId;

                this.playerName = player.name;
                this.gameSessionId = player.roomId;

                // Si les propriétés ont changé, on réinitialise le chat
                if (oldName !== this.playerName || oldRoomId !== this.gameSessionId) {
                    this.setupChat();
                }
            });
        }

        // Abonnement aux messages
        this.messagesSubscription = this.chatService.messages.subscribe((messages) => {
            console.log('PlayerChatComponent received messages from subscription:', messages);
            this.messages = messages;
            this.shouldScrollToBottom = true;
            this.cdr.detectChanges();
        });

        // Selon la page où on se trouve, on initialise le chat différemment
        if (this.isGamePage) {
            this.initializeForGamePage();
        } else {
            this.setupChat();
        }
    }

    /**
     * Initialise le chat pour la page de jeu
     * Le ChatService va automatiquement récupérer l'historique si nécessaire
     */
    private initializeForGamePage(): void {
        // Afficher un message temporaire en attendant l'historique
        this.messages = [
            {
                author: 'Système',
                content: "Récupération de l'historique des messages...",
                timestamp: new Date().toLocaleTimeString(),
            },
        ];
        this.shouldScrollToBottom = true;
        this.cdr.detectChanges();
    }

    /**
     * Configure le chat et rejoint la salle spécifiée
     */
    private setupChat(): void {
        if (this.gameSessionId && this.playerName) {
            // Si on n'est pas sur la page de jeu, on ajoute un message de test
            if (!this.isGamePage) {
                this.messages = [
                    {
                        author: 'Système',
                        content: "Message de test - Si vous voyez ce message, l'affichage fonctionne correctement",
                        timestamp: new Date().toLocaleTimeString(),
                    },
                ];
                this.shouldScrollToBottom = true;
                this.cdr.detectChanges();
            }

            // Rejoindre la salle de chat
            this.chatService.joinGameRoom(this.gameSessionId, this.playerName);
        } else {
            console.error('PlayerChatComponent: gameSessionId or playerName is missing');
        }
    }

    ngAfterViewChecked(): void {
        if (this.shouldScrollToBottom) {
            this.scrollToBottom();
            this.shouldScrollToBottom = false;
        }
    }

    ngOnDestroy(): void {
        console.log('PlayerChatComponent: unsubscribing');
        this.messagesSubscription?.unsubscribe();
        this.playerSubscription?.unsubscribe();

        // Ne jamais quitter la salle en cas de navigation entre pages
        // Le ChatService conserve les informations nécessaires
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
            const container = this.chatContainer.nativeElement;
            container.scrollTop = container.scrollHeight;
        } catch (err) {
            console.error('Erreur lors du défilement vers le bas:', err);
        }
    }
}
