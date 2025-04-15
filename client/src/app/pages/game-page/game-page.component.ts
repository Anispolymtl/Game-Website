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
import { MouseButton } from '@common/enums';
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
    actionButtonText: string;
    roomId: string | undefined;
    playerName: string | undefined;

    readonly actionTextDefault: string;
    readonly movementTextDefault: string;
    readonly gameplayService: GameplayManagerService;

    private actionModeSubscription: Subscription;
    private readonly playerService: PlayerService;
    private readonly router: Router;

    constructor() {
        this.router = inject(Router);
        this.gameplayService = inject(GameplayManagerService);
        this.playerService = inject(PlayerService);

        this.actionTextDefault = 'Action';
        this.movementTextDefault = 'Movement';
        this.actionButtonText = this.actionTextDefault;

        this.roomId = this.playerService.getPlayer.roomId;
        this.playerName = this.playerService.getPlayer.name;

        this.actionModeSubscription = this.gameplayService
            .getActionModeObservable()
            .subscribe((isActionMode: boolean) => this.updateActionButtonText(isActionMode));

        if (!sessionStorage.getItem('gamePageVisited')) {
            sessionStorage.setItem('gamePageVisited', 'true');
        } else {
            this.router.navigate(['/home']);
        }
    }

    @HostListener('document:keydown', ['$event'])
    handleKeyboardEvent(event: KeyboardEvent): void {
        const activeElement = document.activeElement as HTMLElement;
        const isTextInput = activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA';

        if (!isTextInput && (event.key === 'd' || event.key === 'D')) {
            this.gameplayService.toggleDebugMode();
        }
    }

    ngOnDestroy(): void {
        this.actionModeSubscription.unsubscribe();
    }

    onAction(event: MouseEvent): void {
        if (event.button === MouseButton.LEFT) {
            this.gameplayService.updateActionMode();
        }
    }

    private updateActionButtonText(isActionMode: boolean): void {
        this.actionButtonText = isActionMode ? this.movementTextDefault : this.actionTextDefault;
    }
}
