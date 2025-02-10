import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_IMAGE_URL, API_URL } from '@common/constants';
import { GameInfo, GameInfoHttpResponse } from '@common/interfaces';
import { catchError, Observable } from 'rxjs';

// METTRE NOS TYPES DE RETOUR PARTOUT!!

@Injectable({
    providedIn: 'root',
})
export class CommunicationService {
    private readonly http = inject(HttpClient);

    uploadImage(file: File) {
        const formData = new FormData();
        formData.append('image', file);

        const url = `${API_IMAGE_URL}/preview`;
        this.http.post<{ imageUrl: string }>(url, formData).pipe(
            catchError((error) => {
                throw new Error(`Error uploading image: ${error}`);
            }),
        );
    }

    // Ask if we can return two types depending on response status
    saveGame(game: GameInfo): Observable<GameInfoHttpResponse> {
        return this.http.post<GameInfoHttpResponse>(API_URL, game).pipe();
    }

    updateGame(game: GameInfo): Observable<GameInfoHttpResponse> {
        return this.http.put<GameInfoHttpResponse>(API_URL, game).pipe();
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
