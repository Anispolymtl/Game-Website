import { ChangeDetectorRef, Component, EventEmitter, Output, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BoardService } from '@app/services/board/board.service';
import { BoardSizeKey } from '@common/constants';
import { GameMode, MapSize } from '@common/enums';

@Component({
    selector: 'app-new-game-popup',
    imports: [],
    templateUrl: './new-game-popup.component.html',
    styleUrl: './new-game-popup.component.scss',
})
export class NewGamePopupComponent {
    @Output() cancelled = new EventEmitter<boolean>();

    displaySizeText: string;
    displayPlayerCountText: string;
    displayItemsCountText: string;

    private size: BoardSizeKey;
    private selectedMode: GameMode;
    private readonly router: Router;
    private readonly boardService: BoardService;
    private readonly cdr: ChangeDetectorRef;

    constructor() {
        this.router = inject(Router);
        this.boardService = inject(BoardService);
        this.cdr = inject(ChangeDetectorRef);

        this.size = 'SMALL';
        this.selectedMode = GameMode.CTF;
        this.displaySizeText = '';
        this.displayPlayerCountText = '';
        this.displayItemsCountText = '';
    }

    get boardSize(): BoardSizeKey {
        return this.size;
    }

    get boardSelectedMode(): GameMode {
        return this.selectedMode;
    }

    handleModeSelection(event: Event): void {
        const inputMode = event.target as HTMLSelectElement;
        this.selectedMode = inputMode.value === 'CTF' ? GameMode.CTF : GameMode.NORMAL;
    }

    handleCancel(): void {
        this.cancelled.emit(true);
    }

    handleSizeSelection(event: Event): void {
        const selectedSize = event.target as HTMLSelectElement;

        switch (selectedSize.value as MapSize) {
            case MapSize.SMALL:
                this.displaySizeText = '10 x 10';
                this.displayPlayerCountText = '2 joueurs';
                this.displayItemsCountText = '2 items';
                this.size = MapSize.SMALL;
                break;
            case MapSize.MEDIUM:
                this.displaySizeText = '15 x 15';
                this.displayPlayerCountText = '2 à 4 joueurs';
                this.displayItemsCountText = '4 items';
                this.size = MapSize.MEDIUM;
                break;
            case MapSize.LARGE:
                this.displaySizeText = '20 x 20';
                this.displayPlayerCountText = '2 à 6 joueurs';
                this.displayItemsCountText = '6 items';
                this.size = MapSize.LARGE;
                break;
            default:
                break;
        }

        this.cdr.detectChanges();
    }

    async onSubmit(event: Event): Promise<void> {
        event.preventDefault();

        this.boardService.loadEmptyGameInfo(this.size, this.selectedMode);

        try {
            const result = await this.router.navigate(['/edit']);
            if (result) {
                this.handleCancel();
            }
        } catch (error) {
            throw new Error('Error while navigating to board');
        }
    }
}
