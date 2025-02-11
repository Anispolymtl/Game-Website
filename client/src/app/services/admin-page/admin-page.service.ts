import { Injectable, inject } from '@angular/core';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameInfo } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdminPageService {
    games$: Observable<GameInfo[]>;

    isSaving = false;
    private games = new BehaviorSubject<GameInfo[]>([]);

    private readonly communicationService = inject(CommunicationService);

    constructor() {
        this.games$ = this.games.asObservable();
        this.loadGames();
    }

    updateGame(updatedGame: GameInfo): void {
        this.communicationService.updateGame(updatedGame).subscribe(() => {
            this.loadGames();
        });
    }

    deleteGame(id: string): void {
        try {
            this.communicationService.deleteGame(id).subscribe(() => {
                this.loadGames();
            });
        } catch (error) {
            throw new Error('Error deleting game');
        }
    }

    loadGames(): void {
        this.communicationService.getAllGames(false).subscribe((gameInfos) => {
            this.games.next(gameInfos);
        });
    }
}
