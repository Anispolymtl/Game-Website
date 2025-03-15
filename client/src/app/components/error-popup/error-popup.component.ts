import { Component, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { Log } from '@common/interfaces';
import { Observable, Subscription } from 'rxjs';

@Component({
    selector: 'app-error-popup',
    imports: [],
    templateUrl: './error-popup.component.html',
    styleUrl: './error-popup.component.scss',
})
export class ErrorPopupComponent implements OnDestroy {
    errorLog$: Observable<Log>;
    isVisible: boolean;
    isLockError: boolean;
    errorLog: Log = { title: '', errors: [] };

    private isLockErrorSubscription: Subscription;

    constructor(
        private readonly errorService: ErrorPopupService,
        private readonly router: Router,
        private readonly socketService: SocketClientService,
        private readonly playerService: PlayerService,
    ) {
        this.isVisible = false;
        this.isLockError = false;
        this.errorLog$ = this.errorService.errorLog$;
        this.errorLog$.subscribe((log) => {
            this.isVisible = log.errors.length > 0;
            this.errorLog = log;
        });

        if (!this.isLockErrorSubscription) {
            this.isLockErrorSubscription = this.errorService.isLockError$.subscribe((bool) => {
                this.isLockError = bool;
            });
        }
    }

    ngOnDestroy(): void {
        if (this.isLockErrorSubscription) {
            this.isLockErrorSubscription.unsubscribe();
        }
    }

    navigateToHome(): void {
        this.socketService.disconnect();
        this.router.navigate(['/home']);
        this.socketService.connect();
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
                this.errorService.showLockError(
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
        this.errorService.clearError();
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
