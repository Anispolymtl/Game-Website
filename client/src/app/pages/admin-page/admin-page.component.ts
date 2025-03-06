import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameInfoTileComponent } from '@app/components/game-info-tile/game-info-tile.component';
import { NewGamePopupComponent } from '@app/components/new-game-popup/new-game-popup.component';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { GameInfo } from '@common/interfaces';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-admin-page',
    standalone: true,
    imports: [RouterLink, NewGamePopupComponent, GameInfoTileComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})
export class AdminPageComponent implements OnInit, OnDestroy {
    showNewGamePopup: boolean;
    games: GameInfo[];

    private subscription: Subscription;

    private readonly adminPageService: AdminPageService;
    private readonly cdr: ChangeDetectorRef;

    constructor() {
        this.adminPageService = inject(AdminPageService);
        this.cdr = inject(ChangeDetectorRef);

        this.showNewGamePopup = false;
    }

    ngOnInit(): void {
        this.adminPageService.loadGames();
        this.subscription = this.adminPageService.games$.subscribe((games) => (this.games = games));
        this.adminPageService.isSaving = false;
    }

    ngOnDestroy(): void {
        this.subscription.unsubscribe();
    }

    handleVisibilityChange(event: { updatedGame: GameInfo }): void {
        const { updatedGame } = event;
        this.adminPageService.updateGame(updatedGame);
    }

    handleDeleteGame(id: string): void {
        this.adminPageService.deleteGame(id);
    }

    handleNewGame(): void {
        this.showNewGamePopup = true;
        this.cdr.detectChanges();
    }

    cancelNewGame(event: { isCanceled: boolean }): void {
        this.showNewGamePopup = !event.isCanceled;
        this.cdr.detectChanges();
        this.adminPageService.loadGames();
    }
}
