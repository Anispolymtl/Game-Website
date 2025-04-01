import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NotificationPopupComponent } from '@app/components/notification-popup/notification-popup.component';
import { WaitRoomPlayerComponent } from '@app/components/wait-room-player/wait-room-player.component';
import { BoardService } from '@app/services/board/board.service';
import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameMode, KICK_REDIRECT_DELAY, MIN_ROOM_PLAYERS } from '@common/constants';
import { GameInfo, Log, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-wait-page',
    imports: [CommonModule, FormsModule, NotificationPopupComponent, WaitRoomPlayerComponent],
    templateUrl: './wait-page.component.html',
    styleUrls: ['./wait-page.component.scss'],
})
export class WaitPageComponent implements OnInit, OnDestroy {
    accessCode: string;
    playersList: Player[];
    messages: { user: string; text: string; time: string }[];
    newMessage: string;
    maxPlayers: number; // Ajouter un compteur pour le nombre de joueurs dans la vue
    isRoomLocked: boolean;
    currentPlayer: Player;

    private playerListSubscription: Subscription;

    private readonly gameplayService: GameplayManagerService;
    private readonly playerService: PlayerService;
    private readonly socketService: SocketClientService;
    private readonly errorService: NotificationPopupService;
    private readonly boardService: BoardService;
    private readonly router: Router;

    constructor() {
        this.playerService = inject(PlayerService);
        this.socketService = inject(SocketClientService);
        this.errorService = inject(NotificationPopupService);
        this.router = inject(Router);
        this.gameplayService = inject(GameplayManagerService);
        this.boardService = inject(BoardService);

        const gameInfo = sessionStorage.getItem('game-info');
        if (gameInfo) {
            this.boardService.loadGameInfo(JSON.parse(gameInfo) as GameInfo);
        }

        this.playersList = [];
        this.messages = [];
        this.newMessage = '';
        this.isRoomLocked = false;
        this.currentPlayer = this.playerService.getPlayer;
        this.maxPlayers = this.playerService.maxPlayers;

        if (this.currentPlayer.roomId) {
            this.accessCode = this.currentPlayer.roomId;
        }

        this.configureSockets();

        if (!sessionStorage.getItem('waitPageVisited')) {
            sessionStorage.setItem('waitPageVisited', 'true');
        } else {
            this.router.navigate(['/home']);
        }
    }

    ngOnInit(): void {
        if (!this.accessCode) {
            this.loadAccessCode();
        }

        if (!this.playerListSubscription) {
            this.playerListSubscription = this.playerService.playerList$.subscribe((players) => {
                this.playersList = players;
            });
        }
        this.saveAccessCode();
    }

    ngOnDestroy() {
        if (this.playerListSubscription) {
            this.playerListSubscription.unsubscribe();
        }

        this.socketService.off(SocketEvent.roomAutoLock, this.lockRoomListener);
        this.socketService.off(SocketEvent.roomLocked, this.lockRoomListener);
        this.socketService.off(SocketEvent.roomUnlocked, this.unlockRoomListener);
        this.socketService.off(SocketEvent.playerRemoved, this.hasBeenKickedListener);
    }

    configureSockets(): void {
        this.socketService.on(SocketEvent.roomAutoLock, this.lockRoomListener);
        this.socketService.on(SocketEvent.roomLocked, this.lockRoomListener);
        this.socketService.on(SocketEvent.roomUnlocked, this.unlockRoomListener);
        this.socketService.on(SocketEvent.playerRemoved, this.hasBeenKickedListener);
    }

    lockRoom(): void {
        if (this.playersList.length < MIN_ROOM_PLAYERS) {
            this.errorService.showError(
                this.setError(
                    'Il ne sera pas possible de commencer une partie.',
                    'Il faut un minimum de deux joueurs pour pouvoir commencer la partie.',
                ),
            );
        }

        this.socketService.emit(SocketEvent.toggleRoomLock);
    }

    unlockRoom(): void {
        if (this.playersList.length === this.maxPlayers) {
            if (!this.playerService.isAllPlayersReady()) {
                this.socketService.emit(SocketEvent.toggleRoomLock);
            } else {
                this.errorService.showError(
                    this.setError(
                        "Il n'est pas possible de débarré la salle.",
                        `Il faut avoir ${this.maxPlayers - 1} joueurs ou moins pour pouvoir débarrer la salle.`,
                    ),
                );
            }
        } else {
            this.socketService.emit(SocketEvent.toggleRoomLock);
        }
    }

    showLockError(): void {
        this.errorService.showError(
            this.setError(
                'Impossible de faire cette action',
                'Raison: La salle est verouillé. Veuillez la déverouillez pour pouvoir exécuter cet action.',
            ),
        );
        return;
    }

    startGame(): void {
        if (this.playerService.getRoomPlayerCount < MIN_ROOM_PLAYERS) {
            this.errorService.showError(
                this.setError('Impossible de commencer la partie', 'Raison: il faut un minimum de deux joueurs pour commencer.'),
            );
            return;
        } else if (!this.isRoomLocked) {
            this.errorService.showError(this.setError('Impossible de commencer la partie', "Raison: la salle n'est pas vérouillé."));
            return;
        } else if (this.playerService.getPlayerList.some((player: Player) => !player.isReady)) {
            this.errorService.showError(
                this.setError('Impossible de faire cette action', 'Tous les joueurs doivent être prêts pour effectuer cette action.'),
            );
            return;
        }
        else if (this.boardService.gameMode === GameMode.CTF && this.playersList.length % 2 !== 0) {
            console.log('Current Game Mode:', this.boardService.gameMode, 'CTF Mode:', GameMode.CTF);
            this.errorService.showError(
                this.setError('Impossible de commencer la partie', 'Le mode CTF nécessite un nombre pair de joueurs.'),
            );
            return;
        }
        this.gameplayService.startGame();
    }

    sendMessage(): void {
        const gmtDate = new Date();
        const hours = String(gmtDate.getUTCHours()).padStart(2, '0');
        const minutes = String(gmtDate.getUTCMinutes()).padStart(2, '0');
        const seconds = String(gmtDate.getUTCSeconds()).padStart(2, '0');
        const utcTime = `${hours}:${minutes}:${seconds}`;
        if (this.newMessage.trim()) {
            const message = {
                user: this.currentPlayer.name,
                text: this.newMessage.trim(),
                time: utcTime,
            };
            this.messages.push(message);
            this.newMessage = '';
            this.scrollToBottom();
        }
    }

    private hasBeenKickedListener = (playerId?: string) => {
        if (playerId && playerId === this.currentPlayer.id) {
            this.socketService.emit(SocketEvent.leaveRoom, this.currentPlayer.roomId);
            this.errorService.showError(this.setError('Vous allez être redirigé vers le menu.', 'Raison: Vous avez été exclu de la partie.'));
            // Changez la redirection vers la page d'accueil dans le notification service
            setTimeout(() => {
                this.router.navigate(['/home']);
            }, KICK_REDIRECT_DELAY);
        } else if (playerId && playerId === 'allPlayers') {
            this.socketService.emit(SocketEvent.leaveRoom, this.currentPlayer.roomId);
            this.errorService.showError(this.setError('Vous allez être redirigé vers le menu.', "Raison: L'hôte s'est déconnecté de la partie."));
            // Changez la redirection vers la page d'accueil dans le notification service
            setTimeout(() => {
                this.router.navigate(['/home']);
            }, KICK_REDIRECT_DELAY);
        } else {
            this.playerService.setPlayerList(this.playerService.getPlayerList.filter((player: Player) => player.id !== playerId));
        }
    };

    private lockRoomListener = (response?: string) => {
        if (response && response === 'roomLocked') {
            this.isRoomLocked = true;
        }
    };

    private unlockRoomListener = (response?: string) => {
        if (response && response === 'roomUnlocked') {
            this.isRoomLocked = false;
        }
    };

    private saveAccessCode(): void {
        localStorage.setItem('accessCode', this.accessCode);
    }

    private scrollToBottom(): void {
        setTimeout(() => {
            const chatMessages = document.querySelector('.chat-messages');
            if (chatMessages) {
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
        }, 0);
    }

    private loadAccessCode(): void {
        const storedAccessCode = localStorage.getItem('accessCode');
        if (storedAccessCode) {
            this.accessCode = storedAccessCode;
        }
    }

    private setError(title: string, error: string): Log {
        const errors: string[] = [];
        errors.push(error);
        const errorLog: Log = {
            title,
            errors,
        };
        return errorLog;
    }
}
