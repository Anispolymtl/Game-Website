import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameMode, getGenericGameinfo } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdminPageService {
    router = inject(Router);
    communicationService = inject(CommunicationService);

    games$: Observable<GameInfo[]>;
    private games = new BehaviorSubject<GameInfo[]>([]);

    private serverGames: GameInfo[];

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
        return getGenericGameinfo('SMALL', GameMode.CTF);
    }

    // TODO
    async updateGame(name: string, visibility: boolean): Promise<void> {
        const gameBoards = this.games.value;
        const updatedBoards = gameBoards.map((game) => (game.name === name ? { ...game, visibility } : game));
        this.games.next(updatedBoards);
    }

    // Fonctionne
    async saveGame(game: GameInfo) {
        this.communicationService.saveGame(game);
        const newArray = await this.communicationService.getAllGames(false);
        this.games.next(newArray);

        this.router.navigate(['/admin-page']);
    }

    // FONCTIONNE
    async deleteGame(name: string): Promise<void> {
        try {
            this.communicationService.deleteGame(name);
            const updatedBoards = await this.communicationService.getAllGames(false);
            this.games.next(updatedBoards);
        } catch (error) {
            throw new Error('Error deleting game');
        }
    }

    private async initializeGames() {
        this.serverGames = await this.communicationService.getAllGames(false);
        this.games.next(this.serverGames);
    }
}
