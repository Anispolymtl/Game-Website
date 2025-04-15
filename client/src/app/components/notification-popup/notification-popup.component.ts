import { Component, inject, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { Log } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Observable, Subscription } from 'rxjs';

@Component({
    selector: 'app-notification-popup',
    imports: [],
    templateUrl: './notification-popup.component.html',
    styleUrl: './notification-popup.component.scss',
})
export class NotificationPopupComponent implements OnDestroy {
    isVisible: boolean;
    isLockError: boolean;
    isEndGame: boolean;
    errorLog: Log;

    private _errorLog$: Observable<Log>;

    private isLockErrorSubscription: Subscription;
    private readonly notificationService: NotificationPopupService;
    private readonly router: Router;
    private readonly socketService: SocketClientService;
    private readonly playerService: PlayerService;

    constructor() {
        this.notificationService = inject(NotificationPopupService);
        this.router = inject(Router);
        this.socketService = inject(SocketClientService);
        this.playerService = inject(PlayerService);

        this.isVisible = false;
        this.isLockError = false;
        this.isEndGame = false;
        this.errorLog = { title: '', errors: [] };

        this._errorLog$ = this.notificationService.errorLog$;
        this._errorLog$.subscribe((log) => {
            this.isVisible = log.errors.length > 0;
            this.errorLog = log;
        });

        if (!this.isLockErrorSubscription) {
            this.isLockErrorSubscription = this.notificationService.isLockError$.subscribe((bool) => {
                this.isLockError = bool;
            });
        }

        this.socketService.on(SocketEvent.EndGame, () => (this.isEndGame = true));
    }

    ngOnDestroy(): void {
        if (this.isLockErrorSubscription) {
            this.isLockErrorSubscription.unsubscribe();
        }
    }

    async navigateToHome(disconnect: boolean): Promise<void> {
        if (disconnect) {
            this.socketService.emit(SocketEvent.LeaveRoom, this.playerService.getPlayer.roomId);
        }
        await this.router.navigate(['/home']);
        this.notificationService.clearError();
    }

    async retryToConnect(): Promise<void> {
        try {
            if (!this.playerService.getPlayer.roomId) {
                throw new Error('ERROR: NO ROOMID IN CURRENTPLAYER');
            }

            const response = await this.socketService.joinRoom(this.playerService.getPlayer.roomId);

            if (response.success) {
                this.closePopup();
            } else if (response.error) {
                this.notificationService.showLockError(
                    this.setError(
                        'Échec de la reconnexion.',
                        `La reconnexion à la salle ${response.roomId} a échoué car elle est toujours vérouillé. 
                        Veuillez réessayer ou quitter vers le menu.`,
                    ),
                );
            }
        } catch (error) {
            throw new Error('Error while reconnecting in creationForm');
        }
    }

    closePopup(): void {
        this.notificationService.clearError();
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
