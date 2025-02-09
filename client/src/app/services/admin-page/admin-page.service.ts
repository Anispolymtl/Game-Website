import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameMode } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';
import { HelperService } from '../helper-service/helper.service';

@Injectable({
    providedIn: 'root',
})
export class AdminPageService {
    private readonly router = inject(Router);
    private readonly communicationService = inject(CommunicationService);
    private readonly helperService = inject(HelperService);

    games$: Observable<GameInfo[]>;
    private games = new BehaviorSubject<GameInfo[]>([]);

    constructor() {
        this.games$ = this.games.asObservable();
        this.initializeGames();
    }

    // TODO
    getGame(name: string): GameInfo {
        // logique pour serveur/communication service
        const gameIndex = this.games.value.findIndex((g) => g.name === name);
        if (gameIndex !== -1) {
            const currentArray = [...this.games.value];
            return currentArray[gameIndex];
        }
        return this.helperService.getGenericGameinfo('SMALL', GameMode.CTF);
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
