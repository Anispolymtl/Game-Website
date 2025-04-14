import { CommonModule } from '@angular/common';
import { Component, EventEmitter, inject, OnDestroy, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { MAX_ROOMCODE_CHARACTERS } from '@common/constants';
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
    @Output() cancelled = new EventEmitter<boolean>();

    accessCode: string;
    errorMessage: string;

    private readonly socketClientService: SocketClientService;
    private readonly router: Router;
    private readonly playerService: PlayerService;

    constructor() {
        this.accessCode = '';
        this.errorMessage = '';
        this.socketClientService = inject(SocketClientService);
        this.router = inject(Router);
        this.playerService = inject(PlayerService);
        this.socketClientService.on(SocketEvent.RoomJoined, this.roomJoinedListener);
        this.socketClientService.on(SocketEvent.UpdateCurrentPlayer, this.playerUpdateListener);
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

    ngOnDestroy(): void {
        this.socketClientService.off(SocketEvent.RoomJoined, this.roomJoinedListener);
        this.socketClientService.off(SocketEvent.UpdateCurrentPlayer, this.playerUpdateListener);
    }

    closePopup(): void {
        this.cancelled.emit(true);
    }

    isAccessCodeValidForTesting(code: string): boolean {
        return this.isAccessCodeValid(code);
    }

    private isAccessCodeValid(accessCode: string): boolean {
        if (accessCode.length !== MAX_ROOMCODE_CHARACTERS || !/^[0-9]{4}$/.test(accessCode)) {
            this.errorMessage = "Le code d'accès doit être un nombre à 4 chiffres.";
            return false;
        }
        return true;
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
