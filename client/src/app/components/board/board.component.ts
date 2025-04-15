import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, Inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { BoardTileComponent } from '@app/components/board-tile/board-tile.component';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { TileInteractionService } from '@app/interfaces/tile-interaction-service';
import { BoardService } from '@app/services/board/board.service';
import { GameplayManagerService } from '@app/services/gameplay-manager/gameplay-manager.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { BOARD_VISUAL_HEIGHT, BOARD_VISUAL_WIDTH } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import html2canvas from 'html2canvas';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-board',
    imports: [BoardTileComponent, CommonModule],
    templateUrl: './board.component.html',
    styleUrl: './board.component.scss',
    standalone: true,
})
export class BoardComponent implements OnInit, OnDestroy {
    @ViewChild('capture', { static: false }) private _captureElement: ElementRef;

    boardVisualHeight: string;
    boardVisualWidth: string;

    tileVisualHeight: string;
    tileVisualWidth: string;

    isEditMode: boolean;

    readonly boardService: BoardService;
    private screenshotSubscription: Subscription;
    private handlingService: TileInteractionService;

    constructor(@Inject(Router) private router: Router) {
        if (this.router.url.includes('/edit')) {
            this.isEditMode = true;
            this.handlingService = inject(PaintingToolService);
        } else if (this.router.url.includes('/game')) {
            this.isEditMode = false;
            this.handlingService = inject(GameplayManagerService);
        }
        this.boardService = inject(BoardService);
        this.handlePreLoad();
        this.boardVisualHeight = BOARD_VISUAL_HEIGHT;
        this.boardVisualWidth = BOARD_VISUAL_WIDTH;
    }

    ngOnInit(): void {
        this.tileVisualHeight = `${BOARD_VISUAL_HEIGHT} / ${this.boardService.height}`;
        this.tileVisualWidth = `${BOARD_VISUAL_WIDTH} / ${this.boardService.width}`;
        this.screenshotSubscription = this.boardService.getScreenshotObservable().subscribe(() => {
            this.screenShot();
        });
    }

    ngOnDestroy(): void {
        if (this.screenshotSubscription) this.screenshotSubscription.unsubscribe();
    }

    getSizeArray(size: number): number[] {
        return Array.from({ length: size });
    }

    handleClick(clickEvent: TileClickEvent): void {
        this.handlingService.handleTileAction(clickEvent);
    }

    preventDefault(event: MouseEvent): void {
        event.preventDefault();
    }

    private screenShot(): void {
        const QUALITY_PERCENTAGE = 0.8;

        if (!this._captureElement) return;
        html2canvas(this._captureElement.nativeElement).then((canvas: HTMLCanvasElement) => {
            canvas.toBlob(
                (blob: Blob | null) => {
                    if (!blob) return;
                    this.boardService.uploadImage(blob).subscribe(async () => this.router.navigate(['/admin-page']));
                },
                'image/webp',
                QUALITY_PERCENTAGE,
            );
        });
    }

    private handlePreLoad(): void {
        try {
            void this.boardService.board;
        } catch {
            const gameInfo = sessionStorage.getItem('game-info');

            if (!gameInfo) {
                this.router.navigate(['/admin-page']);
            } else {
                this.boardService.loadGameInfo(JSON.parse(gameInfo) as GameInfo);
            }
        }
    }
}
