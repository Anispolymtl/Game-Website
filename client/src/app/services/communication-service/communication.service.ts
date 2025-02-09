import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, API_IMAGE_URL } from '@common/constants';
import { GameInfo, Log } from '@common/interfaces';
import { catchError, firstValueFrom, Observable } from 'rxjs';

// METTRE NOS TYPES DE RETOUR PARTOUT!!

@Injectable({
    providedIn: 'root',
})
export class CommunicationService {
    private readonly http = inject(HttpClient);

    async getImageUrl(filename: string): Promise<string> {
        return `${API_IMAGE_URL}/${filename}`;
    }

    async uploadImage(file: File): Promise<string> {
        const formData = new FormData();
        formData.append('file', file);

        const url = `${API_IMAGE_URL}/upload`;
        const response = await firstValueFrom(
            this.http.post<{ imageUrl: string }>(url, formData).pipe(
                catchError((error) => {
                    throw new Error(`Error uploading image: ${error}`);
                }),
            ),
        );
        return response.imageUrl;
    }

    async deleteImage(filename: string): Promise<void> {
        const url = `${API_IMAGE_URL}/${filename}`;
        await firstValueFrom(
            this.http.delete(url).pipe(
                catchError((error) => {
                    throw new Error(`Error deleting image ${filename}: ${error}`);
                }),
            ),
        );
    }

    async overrideImage(filename: string, file: File): Promise<string> {
        const formData = new FormData();
        formData.append('file', file);

        const url = `${API_IMAGE_URL}/override/${filename}`;
        const response = await firstValueFrom(
            this.http.put<{ imageUrl: string }>(url, formData).pipe(
                catchError((error) => {
                    throw new Error(`Error replacing image ${filename}: ${error}`);
                }),
            ),
        );
        return response.imageUrl;
    }

    async updateGameImage(game: GameInfo, newFile: File): Promise<GameInfo> {
        if (game.imageLink) {
            await this.overrideImage(game.imageLink, newFile);
        }
        return game;
    }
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
