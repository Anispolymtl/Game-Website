import { Component, inject, OnDestroy } from '@angular/core';
import { BoardContainerComponent } from '@app/components/board-container/board-container.component';
import { ErrorPopupComponent } from '@app/components/error-popup/error-popup.component';
import { PlayerChatComponent } from '@app/components/player-chat/player-chat.component';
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
        ErrorPopupComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent implements OnDestroy {
    readonly ACTION_TEXT: string;
    readonly MOVEMENT_TEXT: string;

    actionModeSubscription: Subscription;
    actionText: string;
    private readonly gameplayService: GameplayManagerService;

    constructor() {
        this.ACTION_TEXT = 'Action';
        this.MOVEMENT_TEXT = 'Movement';

        this.actionText = this.ACTION_TEXT;

        this.gameplayService = inject(GameplayManagerService);

        this.actionModeSubscription = this.gameplayService.getActionModeObservable()
            .subscribe((isActionMode: boolean) => this.updateActionMode(isActionMode));
    }

    ngOnDestroy(): void {
        this.actionModeSubscription.unsubscribe();
    }

    updateActionMode(isActionMode: boolean) {
        this.actionText = isActionMode ? this.ACTION_TEXT : this.MOVEMENT_TEXT;
    }

    onAction(event: MouseEvent) {
        if (event.button === MouseButton.LEFT) this.gameplayService.updateActionMode();
    }
}
