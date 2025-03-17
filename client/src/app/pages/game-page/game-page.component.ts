import { Component, inject, OnDestroy } from '@angular/core';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { NotificationPopupComponent } from '@app/components/notification-popup/notification-popup.component';
import { PlayerChatComponent } from '@app/components/player-chat/player-chat.component';
import { PlayerCombatComponent } from '@app/components/player-combat/player-combat.component';
import { PlayerInfoComponent } from '@app/components/player-info/player-info.component';
import { PlayerInventoryComponent } from '@app/components/player-inventory/player-inventory.component';
import { PlayerListComponent } from '@app/components/player-list/player-list.component';
import { PlayerTimerComponent } from '@app/components/player-timer/player-timer.component';
import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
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

    isInCombat: boolean;

    actionModeSubscription: Subscription;
    actionButtonText: string;
    private readonly gameplayService: GameplayManagerService;

    constructor() {
        this.actionTextDefault = 'Action';
        this.movementTextDefault = 'Movement';

        this.isInCombat = false;

        this.actionButtonText = this.actionTextDefault;

        this.gameplayService = inject(GameplayManagerService);

        this.actionModeSubscription = this.gameplayService
            .getActionModeObservable()
            .subscribe((isActionMode: boolean) => this.updateActionMode(isActionMode));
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

    toggleCombatView() {
        this.isInCombat = true;
    }
}
