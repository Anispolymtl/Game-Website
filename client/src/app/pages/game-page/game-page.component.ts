import { Component, HostListener, inject, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { NotificationPopupComponent } from '@app/components/notification-popup/notification-popup.component';
import { PlayerChatComponent } from '@app/components/player-chat/player-chat.component';
import { PlayerCombatComponent } from '@app/components/player-combat/player-combat.component';
import { PlayerInfoComponent } from '@app/components/player-info/player-info.component';
import { PlayerInventoryComponent } from '@app/components/player-inventory/player-inventory.component';
import { PlayerListComponent } from '@app/components/player-list/player-list.component';
import { PlayerTimerComponent } from '@app/components/player-timer/player-timer.component';
import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
import { PlayerService } from '@app/services/player/player.service';
import { MouseButton } from '@common/constants';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-game-page',
    imports: [
        BoardContainerComponent,
        PlayerInfoComponent,
        PlayerInventoryComponent,
        PlayerListComponent,
        PlayerChatComponent,
        PlayerTimerComponent,
        PlayerCombatComponent,
        NotificationPopupComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent implements OnDestroy {
    readonly actionTextDefault: string;
    readonly movementTextDefault: string;

    actionModeSubscription: Subscription;
    actionButtonText: string;

    readonly gameplayService: GameplayManagerService;
    readonly playerService: PlayerService;
    roomId: string | undefined;
    playerName: string | undefined;
    private readonly router: Router;

    constructor() {
        this.router = inject(Router);
        this.actionTextDefault = 'Action';
        this.movementTextDefault = 'Movement';

        this.actionButtonText = this.actionTextDefault;

        this.gameplayService = inject(GameplayManagerService);
        this.playerService = inject(PlayerService);

        // Initialiser les données pour le chat
        this.roomId = this.playerService.getPlayer.roomId;
        this.playerName = this.playerService.getPlayer.name;

        this.actionModeSubscription = this.gameplayService
            .getActionModeObservable()
            .subscribe((isActionMode: boolean) => this.updateActionMode(isActionMode));

        if (!sessionStorage.getItem('gamePageVisited')) {
            sessionStorage.setItem('gamePageVisited', 'true');
        } else {
            this.router.navigate(['/home']);
        }
    }

    @HostListener('document:keydown', ['$event'])
    handleKeyboardEvent(event: KeyboardEvent) {
        const activeElement = document.activeElement as HTMLElement;
        const isTextInput = activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA';

        if (!isTextInput && (event.key === 'd' || event.key === 'D')) {
            this.gameplayService.toggleDebugMode();
        }
    }

    ngOnDestroy(): void {
        this.actionModeSubscription.unsubscribe();
    }

    updateActionMode(isActionMode: boolean) {
        this.actionButtonText = isActionMode ? this.actionTextDefault : this.movementTextDefault;
    }

    onAction(event: MouseEvent) {
        if (event.button === MouseButton.LEFT) this.gameplayService.updateActionMode();
    }
}
