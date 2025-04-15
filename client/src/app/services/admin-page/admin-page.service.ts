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

    private _games: BehaviorSubject<GameInfo[]>;
    private readonly communicationService: CommunicationService;

    constructor() {
        this.communicationService = inject(CommunicationService);
        this._games = new BehaviorSubject<GameInfo[]>([]);
        this.games$ = this._games.asObservable();
        this.loadGames();
        this.isSaving = false;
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
            this._games.next(gameInfos);
        });
    }
}
