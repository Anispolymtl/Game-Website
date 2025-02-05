import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { catchError, firstValueFrom, map } from 'rxjs';

// METTRE NOS TYPES DE RETOUR PARTOUT!!

@Injectable({
    providedIn: 'root',
})
export class CommunicationService {
    http = inject(HttpClient);
    // TODO
    async getGame(name: string): Promise<GameInfo> {
        const url = `${API_URL}/${name}`;
        return await firstValueFrom(
            this.http.get<GameInfo>(url).pipe(
                catchError((error) => {
                    throw new Error(`Error fetching game ${name} from the server: ${error}`);
                }),
            ),
        );
    }

    // TODO
    async updateGame(game: GameInfo) {
        await firstValueFrom(
            this.http.patch(API_URL, game).pipe(
                catchError((error) => {
                    throw new Error(`Error updating the game : ${game.name}, ${error}`);
                }),
            ),
        );
    }

    // FONCTIONNE
    async getAllGames(onlyVisibleBoards: boolean): Promise<GameInfo[]> {
        return await firstValueFrom(
            this.http.get<GameInfo[]>(API_URL).pipe(
                map((games) => (onlyVisibleBoards ? games.filter((game) => game.visibility) : games)),
                catchError((error) => {
                    throw new Error(`Error fetching all games from the server: ${error}`);
                }),
            ),
        );
    }
    // FONCTIONNE
    async saveGame(game: GameInfo) {
        const response = await this.getGame(game.name);
        if (response === null) {
            await firstValueFrom(
                this.http.post(API_URL, game).pipe(
                    catchError((error) => {
                        throw new Error(`Error saving the game : ${game.name}, ${error}`);
                    }),
                ),
            );
        } else {
            throw new Error(`Error : ${game.name} is already being used.`);
        }
    }

    // Fonctionne
    async deleteGame(name: string) {
        const url = `${API_URL}/${name}`;
        await firstValueFrom(
            this.http.delete(url).pipe(
                catchError((error) => {
                    throw new Error(`Error Deleting the game: ${name} , ${error}`);
                }),
            ),
        );
    }
}
