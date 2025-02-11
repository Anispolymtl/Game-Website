import { Injectable, inject } from '@angular/core';
import { CommunicationService } from '@app/services/communication/communication.service';
import { GameInfo } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class AdminPageService {
    games$: Observable<GameInfo[]>;

    isSaving: boolean;
    private games: BehaviorSubject<GameInfo[]>;

    private readonly communicationService = inject(CommunicationService);

    constructor() {
        this.games$ = this.games.asObservable();
        this.loadGames();
        this.isSaving = false;
        this.games = new BehaviorSubject<GameInfo[]>([]);
    }

    updateGame(updatedGame: GameInfo): void {
        this.communicationService.updateGame(updatedGame).subscribe(() => {
            this.loadGames();
        });
    }

    deleteGame(id: string): void {
        this.communicationService.deleteGame(id).subscribe(() => {
            this.loadGames();
        });
    }

    loadGames(): void {
        this.communicationService.getAllGames(false).subscribe((gameInfos) => {
            this.games.next(gameInfos);
        });
    }
}
