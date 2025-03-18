import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NotificationPopupComponent } from '@app/components/notification-popup/notification-popup.component';
import { WaitRoomPlayerComponent } from '@app/components/wait-room-player/wait-room-player.component';
import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
import { ImageService } from '@app/services/image/image.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { KICK_REDIRECT_DELAY, MIN_ROOM_PLAYERS } from '@common/constants';
import { Log, Player } from '@common/interfaces';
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
    maxPlayers: number;
    isRoomLocked: boolean;
    organizerId: string;
    isOrganizer: boolean;
    id: number;

    readonly imageService: ImageService;
    readonly gameplayService: GameplayManagerService;

    private playerListSubscription: Subscription;
    private currentPlayer: Player;

    private readonly playerService: PlayerService;
    private readonly socketService: SocketClientService;
    private readonly errorService: NotificationPopupService;
    private readonly router: Router;

    constructor() {
        this.imageService = inject(ImageService);
        this.playerService = inject(PlayerService);
        this.socketService = inject(SocketClientService);
        this.errorService = inject(NotificationPopupService);
        this.router = inject(Router);
        this.gameplayService = inject(GameplayManagerService);

        this.playersList = [];
        this.messages = [];
        this.newMessage = '';
        this.isRoomLocked = false;
        this.currentPlayer = this.playerService.getPlayer;
        this.isOrganizer = this.currentPlayer.isOrganizer;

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

    @HostListener('document:keydown', ['$event'])
    handleKeyboardEvent(event: KeyboardEvent) {
        const activeElement = document.activeElement as HTMLElement;
        const isTextInput = activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA';

        if (!isTextInput && (event.key === 'd' || event.key === 'D')) {
            this.gameplayService.enableDebug();
        }
    }

    ngOnInit(): void {
        if (!this.accessCode) {
            this.loadAccessCode();
        }

        if (!this.playerListSubscription) {
            this.playerListSubscription = this.playerService.playerList$.subscribe((players) => {
                this.playersList = players;
                // console.log('Wait room playerList', this.playersList);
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
        if (this.playersList.length >= MIN_ROOM_PLAYERS) {
            this.socketService.emit(SocketEvent.toggleRoomLock);
        } else {
            const errors: string[] = [];
            errors.push('Il faut un minimum de deux joueurs pour pouvoir barrer la salle.');
            const errorLog: Log = {
                title: "Il n'est pas possible de barrer la salle.",
                errors,
            };
            this.errorService.showError(errorLog);
        }
    }

    unlockRoom(): void {
        if (this.playersList.length < this.playerService.maxPlayers) {
            this.socketService.emit(SocketEvent.toggleRoomLock);
        } else {
            const errors: string[] = [];
            errors.push(`Il faut avoir moins de ${this.playerService.maxPlayers} pour pouvoir débarrer la salle.`);
            const errorLog: Log = {
                title: "Il n'est pas possible de débarré la salle.",
                errors,
            };
            this.errorService.showError(errorLog);
        }
    }

    showLockError() {
        const errors: string[] = [];
        errors.push('Raison: La salle est verouillé. Veuillez la déverouillez pour pouvoir exécuter cet action.');
        const errorLog: Log = {
            title: 'Impossible de faire cette action',
            errors,
        };
        this.errorService.showError(errorLog);
        return;
    }

    startGame(): void {
        if (!this.isRoomLocked) {
            const errors: string[] = [];
            errors.push('Raison: La salle est verouillé. Veuillez la déverouillez pour pouvoir exécuter cet action.');
            const errorLog: Log = {
                title: 'Impossible de faire cette action',
                errors,
            };
            this.errorService.showError(errorLog);
            return;
        } else if (this.playerService.getPlayerList.some((player: Player) => !player.isReady)) {
            const errors: string[] = [];
            errors.push('Tous les joueurs doivent être prêts pour effectuer cette action.');
            const errorLog: Log = {
                title: 'Impossible de faire cette action',
                errors,
            };
            this.errorService.showError(errorLog);
            return;
        }
        this.gameplayService.startGame();
    }

    // la fonction devra etre adapter pour passer le format du mesage a travers le socket du socketService :
    // je ne sias pas qui devra contenir une instance du socket service , estce ce composant ou son service.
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
        const errors: string[] = [];
        let title = '';
        // console.log('Receiving hasBeenKicked for :', playerId);
        // console.log('CurrentPlayerId: ', this.currentPlayer.id);
        if (playerId && playerId === this.currentPlayer.id) {
            // console.log('Receiving kick: ', this.currentPlayer.name);
            this.socketService.emit(SocketEvent.leaveRoom, this.currentPlayer.roomId);
            title = 'Vous allez être redirigé vers le menu.';
            errors.push('Raison: Vous avez été exclu de la partie.');

            setTimeout(() => {
                this.router.navigate(['/home']);
            }, KICK_REDIRECT_DELAY);
        } else if (playerId && playerId === 'allPlayers') {
            // console.log('Receiving kick all players: ', this.currentPlayer.name);
            this.socketService.emit(SocketEvent.leaveRoom, this.currentPlayer.roomId);
            title = 'Vous allez être redirigé vers le menu.';
            errors.push("Raison: L'hôte s'est déconnecté de la partie.");
            setTimeout(() => {
                this.router.navigate(['/home']);
            }, KICK_REDIRECT_DELAY);
        } else {
            this.playerService.setPlayerList(this.playerService.getPlayerList.filter((player: Player) => player.id !== playerId));
            if (this.playersList.length < MIN_ROOM_PLAYERS) this.isRoomLocked = false;
        }
        const errorLog: Log = {
            title,
            errors,
        };
        this.errorService.showError(errorLog);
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
}
