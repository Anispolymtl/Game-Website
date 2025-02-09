import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from '@common/constants';
import { GameInfo, Log } from '@common/interfaces';
import { catchError, firstValueFrom, map, Observable } from 'rxjs';

// METTRE NOS TYPES DE RETOUR PARTOUT!!

@Injectable({
    providedIn: 'root',
})
export class CommunicationService {
    private readonly http = inject(HttpClient);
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
    saveGame(game: GameInfo): Observable<Log[]> {
        return this.http.post<Log[]>(API_URL, game).pipe();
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
