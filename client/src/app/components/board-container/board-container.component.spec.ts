import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HttpClient, HttpHandler } from '@angular/common/http';
import { BoardService } from '@app/services/board/board.service';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generator/generic-object-generator.service';
import { GameMode, ItemType, TileType } from '@common/constants';
import { BoardContainerComponent } from './board-container.component';

describe('BoardContainerComponent', () => {
    const SIZE = 10;

    let component: BoardContainerComponent;
    let fixture: ComponentFixture<BoardContainerComponent>;
    let boardService: BoardService;
    let genericObjectGenerator: GenericObjectGeneratorService;

    beforeEach(async () => {

        await TestBed.configureTestingModule({
            imports: [BoardContainerComponent],
            providers: [
                BoardService,
                HttpClient,
                HttpHandler,
                GenericObjectGeneratorService,
            ],
        }).compileComponents();


        fixture = TestBed.createComponent(BoardContainerComponent);
        component = fixture.componentInstance;

        boardService = TestBed.inject(BoardService);
        genericObjectGenerator = TestBed.inject(GenericObjectGeneratorService);

        const gameInfo = genericObjectGenerator.getGenericGameinfo('SMALL', GameMode.NORMAL);
        gameInfo.board = Array(SIZE)
            .fill(null)
            .map(() =>
                Array(SIZE)
                    .fill(null)
                    .map(() => {
                        return { type: TileType.BASE, item: ItemType.NONE };
                    }),
            );

        boardService.loadBoard(gameInfo);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
