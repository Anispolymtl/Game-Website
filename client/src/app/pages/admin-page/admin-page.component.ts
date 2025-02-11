import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { AdminPageTileComponent } from '@app/components/admin-page-tile/admin-page-tile.component';
import { NewGamePopupComponent } from '@app/components/new-game-popup/new-game-popup.component';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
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
    showNewGamePopup: boolean = false;
    games: GameInfo[];

    private subscription: Subscription;

    private readonly adminPageService = inject(AdminPageService);
    private readonly cdr = inject(ChangeDetectorRef);

    ngOnInit() {
        this.adminPageService.loadGames();
        this.subscription = this.adminPageService.games$.subscribe((games) => (this.games = games));
        this.adminPageService.isSaving = false;
    }

    ngOnDestroy() {
        this.subscription.unsubscribe();
    }

    handleVisibilityChange(event: { updatedGame: GameInfo }) {
        const { updatedGame } = event;
        this.adminPageService.updateGame(updatedGame);
    }

    handleDeleteGame(id: string) {
        this.adminPageService.deleteGame(id);
    }

    handleNewGame() {
        this.showNewGamePopup = true;
        this.cdr.detectChanges();
    }

    cancelNewGame(event: { isCanceled: boolean }) {
        this.showNewGamePopup = !event.isCanceled;
        this.cdr.detectChanges();
        this.adminPageService.loadGames();
    }
}
