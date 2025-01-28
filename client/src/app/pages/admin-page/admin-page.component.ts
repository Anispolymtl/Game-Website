import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPageTileComponent } from '@app/components/admin-page-tile/admin-page-tile.component';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { Subscription } from 'rxjs';
//import { Dimensions } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { NewGamePopupComponent } from '@app/components/new-game-popup/new-game-popup.component';


@Component({
    selector: 'app-admin-page',
    standalone: true,
    imports: [RouterLink, AdminPageTileComponent, NewGamePopupComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})

export class AdminPageComponent {

    showNewGamePopup: boolean = false;
    
    games: GameInfo[];
    private subscription: Subscription;

    constructor(private gameService: CommunicationService) { }

    ngOnInit() {
        this.subscription = this.gameService.games$.subscribe( games => this.games = games);
    }

    ngOnDestroy() {
        this.subscription.unsubscribe();
    }

    handleVisibilityChange(event: { id: number, visibility: boolean }) {
        this.gameService.updateGameVisibility(event.id, event.visibility);
    }

    handleDeleteGame(event: {id: number}) {
        this.gameService.deleteGame(event.id);
    }
    
    handleNewGame() {
        this.showNewGamePopup = true;
    }

    cancelNewGame() {
        this.showNewGamePopup = false;
    }

}
