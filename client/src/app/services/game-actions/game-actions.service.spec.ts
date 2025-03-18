import { TestBed } from '@angular/core/testing';

import { BoardService } from '@app/services/board/board.service';
import { GameActionsService } from './game-actions.service';

describe('GameActionsService', () => {
    let service: GameActionsService;

    let mockBoardService: jasmine.SpyObj<BoardService>;

    beforeEach(() => {
        mockBoardService = jasmine.createSpyObj('BoardService', ['']);
        TestBed.configureTestingModule({
            providers: [{ provide: BoardService, useValue: mockBoardService }],
        });
        service = TestBed.inject(GameActionsService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
