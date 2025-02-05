import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { AdminPageTileComponent } from '@app/components/admin-page-tile/admin-page-tile.component';
import { NewGamePopupComponent } from '@app/components/new-game-popup/new-game-popup.component';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameInfo } from '@common/interfaces';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-admin-page',
    standalone: true,
    imports: [AdminPageTileComponent, NewGamePopupComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})
export class AdminPageComponent implements OnInit, OnDestroy {
    adminService = inject(AdminPageService);
    communicationService = inject(CommunicationService);
    showNewGamePopup: boolean = false;

    games: GameInfo[];
    private subscription: Subscription;

    ngOnInit() {
        this.subscription = this.adminService.games$.subscribe((games) => (this.games = games));
    }

    ngOnDestroy() {
        this.subscription.unsubscribe();
    }

    handleVisibilityChange(event: { updatedGame: GameInfo }) {
        const { updatedGame } = event;
        this.adminService.updateGame(updatedGame.name, updatedGame.visibility);
        this.communicationService.updateGame(updatedGame);
    }

    handleDeleteGame(event: { game: GameInfo }) {
        const { game } = event;
        this.adminService.deleteGame(game.name);
    }

    handleNewGame() {
        this.showNewGamePopup = true;
    }

    cancelNewGame(event: { isCanceled: boolean }) {
        this.showNewGamePopup = !event.isCanceled;
    }
}
