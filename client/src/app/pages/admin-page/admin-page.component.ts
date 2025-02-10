import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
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
    showNewGamePopup: boolean = false;

    games: GameInfo[];

    private subscription: Subscription;

    private readonly adminService = inject(AdminPageService);
    private readonly communicationService = inject(CommunicationService);
    private readonly cdr = inject(ChangeDetectorRef);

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

    handleDeleteGame(id: string) {
        this.adminService.deleteGame(id);
    }

    handleNewGame() {
        this.showNewGamePopup = true;
        this.cdr.detectChanges();
    }

    cancelNewGame(event: { isCanceled: boolean }) {
        this.showNewGamePopup = !event.isCanceled;
        this.cdr.detectChanges();
    }
}
