import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameInfo } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdminPageService {
    games$: Observable<GameInfo[]>;

    private games = new BehaviorSubject<GameInfo[]>([]);

    private readonly router = inject(Router);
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

    saveGame(): void {
        this.loadGames();

        this.router.navigate(['/admin-page']);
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
