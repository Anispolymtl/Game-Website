import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { API_URL, GameMode } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdminPageService {
    router = inject(Router);
    games$: Observable<GameInfo[]>;
    private games = new BehaviorSubject<GameInfo[]>([]);

    private serverGames: GameInfo[] = [
        {
            imageLink: '../../../assets/logo.png',
            gamemode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU PREMIER',
            descriptionText: 'Description',
            size: 'SMALL',
            board: [],
        },
        {
            imageLink: '../../../assets/logo.png',
            gamemode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU SECOND',
            descriptionText: 'AHHHHHHHHHHHHhgfhfhgfhfghgfhfhfghfghgfhfghHHH',
            size: 'MEDIUM',
            board: [],
        },
        {
            imageLink: '../../../assets/logo.png',
            gamemode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU DERNIER',
            descriptionText: 'AHHHHHHHHHHHHHHH',
            size: 'LARGE',
            board: [],
        },
        {
            imageLink: '../../../assets/logo.png',
            gamemode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU PERDANT',
            descriptionText: 'AHHHHHHHHHHHHHHH',
            size: 'LARGE',
            board: [],
        },
        {
            imageLink: '../../../assets/logo.png',
            gamemode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: "MANQUE D'INSPIRATION POUR LE TITRE",
            descriptionText: 'AHHHHHHHHHHHHHHH',
            size: 'MEDIUM',
            board: [],
        },
    ];

    constructor() {
        this.games$ = this.games.asObservable();
        this.games.next(this.serverGames);
    }

    async getGame(name: string): Promise<GameInfo> {
        try {
            // logique pour serveur/communication service
            const gameIndex = this.games.value.findIndex((g) => g.name === name);
            if (gameIndex !== -1) {
                const currentArray = [...this.games.value];
                return currentArray[gameIndex];
            }

            const response = await fetch(`${API_URL}/boards/:${name}`, {
                method: 'GET',
                // headers: { "Content-Type": "application/json" },
                // body: JSON.stringify(id),
            });
            if (response.ok) {
                const data = await response.json();
                return data;
            } else {
                throw new Error(`Game ${name} not found`);
            }
        } catch (error) {
            throw new Error(`Error fetching game ${name}`);
        }
    }

    async saveGame(game: GameInfo): Promise<void> {
        // logique serveur/communcationService
        if (game.name === '') {
            const newArray = [...this.games.value, game];
            this.games.next(newArray);
        } else {
            const updatedGameIndex = this.games.value.findIndex((g) => g.name === game.name);
            if (updatedGameIndex !== -1) {
                const newArray = [...this.games.value];
                newArray[updatedGameIndex] = game;
                this.games.next(newArray);
            }
        }

        this.router.navigate(['/admin-page']);
    }

    async updateGameVisibility(name: string, visibility: boolean): Promise<void> {
        const gameBoards = this.games.value;
        const updatedBoards = gameBoards.map((game) => (game.name === name ? { ...game, visibility } : game));
        this.games.next(updatedBoards);
    }

    async deleteGame(name: string): Promise<void> {
        try {
            const gameBoards = this.games.value;
            const updatedBoards = gameBoards.filter((g) => g.name !== name);
            this.games.next(updatedBoards);
        } catch (error) {
            throw new Error('Error deleting game');
        }
    }
}
