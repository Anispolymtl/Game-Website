import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_URL } from '@common/constants';
import { GameInfo, Log } from '@common/interfaces';
import { catchError, Observable } from 'rxjs';

// METTRE NOS TYPES DE RETOUR PARTOUT!!

@Injectable({
    providedIn: 'root',
})
export class CommunicationService {
    private readonly http = inject(HttpClient);

    saveGame(game: GameInfo): Observable<Log[]> {
        return this.http.post<Log[]>(API_URL, game).pipe();
    }

    updateGame(game: GameInfo): Observable<Log[]> {
        return this.http.put<Log[]>(API_URL, game).pipe();
    }

    getAllGames(onlyVisibleBoards: boolean): Observable<GameInfo[]> {
        return this.http.get<GameInfo[]>(`${API_URL}?visibilityParsing=${onlyVisibleBoards}`).pipe(
            catchError((error) => {
                throw new Error(`Error fetching all games from the server: ${error}`);
            }),
        );
    }

    getGame(id: string): Observable<GameInfo> {
        return this.http.get<GameInfo>(`${API_URL}/${id}`).pipe(
            catchError((error) => {
                throw new Error(`Error fetching game ${id} from the server: ${error}`);
            }),
        );
    }

    deleteGame(id: string): Observable<void> {
        return this.http.delete<void>(`${API_URL}/${id}`).pipe(
            catchError((error) => {
                throw new Error(`Error Deleting the game: ${id} , ${error}`);
            }),
        );
    }
}
