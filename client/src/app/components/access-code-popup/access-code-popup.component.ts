import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, OnDestroy, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ACCESS_CODE_LENGTH } from '@common/constants';
import { JoinRoomResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

@Component({
    selector: 'app-access-code-popup',
    templateUrl: './access-code-popup.component.html',
    styleUrls: ['./access-code-popup.component.scss'],
    standalone: true,
    imports: [CommonModule, FormsModule],
})
export class AccessCodePopupComponent implements OnDestroy {
    @Output() cancelled = new EventEmitter<{ isCanceled: boolean }>();

    accessCode: string;
    errorMessage: string;
    hasJoined: boolean;

    private readonly socketClientService: SocketClientService;
    private readonly router: Router;
    private readonly playerService: PlayerService;

    constructor() {
        this.accessCode = '';
        this.errorMessage = '';
        this.hasJoined = false;
        this.socketClientService = inject(SocketClientService);
        this.router = inject(Router);
        this.playerService = inject(PlayerService);
        // Must be 2 different event otherwise the setCurrentPlayer runs every time the room is updated, which we dont want.
        this.socketClientService.on(SocketEvent.roomJoined, this.roomJoinedListener);
        this.socketClientService.on(SocketEvent.updateCurrentPlayer, this.playerUpdateListener);
    }

    async joinGame(event?: KeyboardEvent): Promise<void> {
        if (event && event.type === 'keydown' && event.key !== 'Enter') {
            return;
        }
        try {
            this.errorMessage = '';

            if (!this.isAccessCodeValid(this.accessCode)) {
                return;
            }

            const response = await this.socketClientService.joinRoom(this.accessCode);

            if ((this.errorMessage = response.error)) return;
        } catch (error) {
            this.errorMessage = error instanceof Error ? error.message : String(error);
        }
    }

    ngOnDestroy() {
        this.socketClientService.off(SocketEvent.roomJoined, this.roomJoinedListener);
        this.socketClientService.off(SocketEvent.updateCurrentPlayer, this.playerUpdateListener);
    }

    isAccessCodeValid(accessCode: string): boolean {
        if (accessCode.length !== ACCESS_CODE_LENGTH || !/^[0-9]{4}$/.test(accessCode)) {
            this.errorMessage = "Le code d'accès doit être un nombre à 4 chiffres.";
            return false;
        }
        return true;
    }

    closePopup(): void {
        this.cancelled.emit({
            isCanceled: true,
        });
    }

    private roomJoinedListener = (response?: JoinRoomResponse) => {
        if (response && response.success) {
            if (this.router.url === '/home') {
                this.router.navigate(['/creation-form']);
            }
        }
    };

    private playerUpdateListener = (player?: Player) => {
        if (player) {
            this.playerService.setCurrentPlayer(player);
        }
    };
}
