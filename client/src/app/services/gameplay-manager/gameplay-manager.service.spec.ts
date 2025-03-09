import { TestBed } from '@angular/core/testing';

import { BoardService } from '@app/services/board/board.service';
import { GameplayManagerService } from './gameplay-manager.service';

describe('GameplayManagerService', () => {
    let service: GameplayManagerService;
    let mockBoardService: jasmine.SpyObj<BoardService>;

    beforeEach(() => {
        mockBoardService = jasmine.createSpyObj('BoardService', ['']);

        TestBed.configureTestingModule({
            providers: [{ provide: BoardService, useValue: mockBoardService }],
        });
        service = TestBed.inject(GameplayManagerService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });
});
