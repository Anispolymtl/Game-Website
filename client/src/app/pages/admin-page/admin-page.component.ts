import { Component, OnInit, OnDestroy } from '@angular/core';
import { AdminPageTileComponent } from '@app/components/admin-page-tile/admin-page-tile.component';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { Subscription } from 'rxjs';
import { NewGamePopupComponent } from '@app/components/new-game-popup/new-game-popup.component';
import { GameInfo } from '@common/interfaces';

@Component({
    selector: 'app-admin-page',
    standalone: true,
    imports: [AdminPageTileComponent, NewGamePopupComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})
export class AdminPageComponent implements OnInit, OnDestroy {
    showNewGamePopup: boolean = false;

    games: GameInfo[];
    private subscription: Subscription;

    constructor(private gameService: CommunicationService) {}

    ngOnInit() {
        this.subscription = this.gameService.games$.subscribe((games) => (this.games = games));
    }

    ngOnDestroy() {
        this.subscription.unsubscribe();
    }

    handleVisibilityChange(event: { id: number; visibility: boolean }) {
        this.gameService.updateGameVisibility(event.id, event.visibility);
    }

    handleDeleteGame(event: { id: number }) {
        this.gameService.deleteGame(event.id);
    }

    handleNewGame() {
        this.showNewGamePopup = true;
    }

    cancelNewGame(event: { isCanceled: boolean }) {
        this.showNewGamePopup = !event.isCanceled;
    }
}
