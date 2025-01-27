import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPageTileComponent } from '@app/components/admin-page-tile/admin-page-tile.component';
import { CommunicationService } from '@app/services/communication-service/communication.service';
//import { BehaviorSubject, Observable } from 'rxjs';
//import { Dimensions } from '@common/constants';
import { GameInfo } from '@common/interfaces';


@Component({
    selector: 'app-admin-page',
    standalone: true,
    imports: [RouterLink, AdminPageTileComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})

export class AdminPageComponent {
    games: Array<GameInfo>;  // Declare the games property

    constructor(private gameService: CommunicationService) {  // Inject through constructor
        console.log('Games loaded:', this.games);
        this.games = this.gameService.getAllGames();  // Initialize games
    }

    handleVisibilityChange(event: { id: number, visibility: boolean }) {

        this.gameService.updateGameVisibility(event.id, event.visibility);
        
        this.games = this.games.map(game => 
            game.id === event.id ? { ...game, visibility: event.visibility } : game );

        const visibleGames = this.gameService.getVisibleGames(true);
        
        //console.log('Parent component: Visibility changed', this.games.find(g => g.id === event.id)); // Debug log
        console.log('Visible games', visibleGames);
    }

    handleDeleteGame(event: {id: number}) {
        this.gameService.deleteGame(event.id);
        this.games = this.games.filter(g => g.id !== event.id);
        console.log('Games left:', this.games);
    }
    

}
