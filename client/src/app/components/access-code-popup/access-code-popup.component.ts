import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnDestroy, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ACCESS_CODE_LENGTH } from '@common/constants';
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

    constructor(
        private socketClientService: SocketClientService,
        private router: Router,
        private playerService: PlayerService,
    ) {
        this.accessCode = '';
        this.errorMessage = '';
        this.hasJoined = false;
        // Must be 2 different event otherwise the setCurrentPlayer runs every time the room is updated, which we dont want.
        this.socketClientService.on(SocketEvent.roomUpdated, this.roomUpdateListener);
        this.socketClientService.on(SocketEvent.updateCurrentPlayer, this.playerUpdateListener);
    }

    async joinGame(): Promise<void> {
        try {
            this.errorMessage = '';

            if (!this.isAccessCodeValid(this.accessCode)) {
                return;
            }

            const response = await this.socketClientService.joinRoom(this.accessCode);

            if ((this.errorMessage = response.error)) return;
        } catch (error) {
            if (error instanceof Error) {
                this.errorMessage = error.message;
            } else {
                this.errorMessage = String(error);
            }
        }
    }

    ngOnDestroy() {
        this.socketClientService.off(SocketEvent.roomUpdated, this.roomUpdateListener);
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
    // TO MODIFY WITH INTERFACE
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private roomUpdateListener = (data: any) => {
        if (data && data.action === 'joined') {
            this.playerService.setPlayerList(data.playerList);
            if (this.router.url === '/home') {
                this.router.navigate(['/creation-form']);
            }
        }
    };
    // TO MODIFY WITH INTERFACE
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private playerUpdateListener = (data: any) => {
        if (data && data.action === 'currentPlayerUpdated') {
            this.playerService.setCurrentPlayer(data.player);
        }
    };
}
