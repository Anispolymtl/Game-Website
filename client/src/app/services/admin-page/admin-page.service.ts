import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameInfo } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdminPageService {
    games$: Observable<GameInfo[]>;

    private games = new BehaviorSubject<GameInfo[]>([]);

    private readonly router = inject(Router);
    private readonly communicationService = inject(CommunicationService);

    constructor() {
        this.games$ = this.games.asObservable();
        this.initializeGames();
    }

    // TODO
    async updateGame(name: string, visibility: boolean): Promise<void> {
        const gameBoards = this.games.value;
        const updatedBoards = gameBoards.map((game) => (game.name === name ? { ...game, visibility } : game));
        this.games.next(updatedBoards);
    }

    // Fonctionne
    saveGame() {
        this.communicationService.getAllGames(false).subscribe((gameInfos) => {
            this.games.next(gameInfos);
        });

        this.router.navigate(['/admin-page']);
    }

    // FONCTIONNE
    deleteGame(id: string) {
        try {
            this.communicationService.deleteGame(id).subscribe(() => {
                this.communicationService.getAllGames(false).subscribe((gameInfos) => {
                    this.games.next(gameInfos);
                });
            });
        } catch (error) {
            throw new Error('Error deleting game');
        }
    }

    private initializeGames() {
        this.communicationService.getAllGames(false).subscribe((gameInfos) => {
            this.games.next(gameInfos);
        });
    }
}
