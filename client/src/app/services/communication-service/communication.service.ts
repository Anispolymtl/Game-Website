import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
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

    saveGame(game: GameInfo): Observable<Log[]> {
        return this.http.post<Log[]>(API_URL, game).pipe();
    }

    updateGame(game: GameInfo) {
        return this.http.put<Log[]>(API_URL, game).pipe();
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
