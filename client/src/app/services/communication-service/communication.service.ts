import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, API_IMAGE_URL } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { catchError, firstValueFrom, map } from 'rxjs';

// METTRE NOS TYPES DE RETOUR PARTOUT!!

@Injectable({
    providedIn: 'root',
})
export class CommunicationService {
    http = inject(HttpClient);

    async getImageUrl(filename: string): Promise<string> {
        return `${API_URL}/image/${filename}`; // ✅ Retourne directement l’URL
    }

    async uploadImage(file: File): Promise<string> {
        const formData = new FormData();
        formData.append('file', file);

        const url = `${API_URL}/image/upload`;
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
        const url = `${API_URL}/image/${filename}`;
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

        const url = `${API_URL}/image/override/${filename}`;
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
