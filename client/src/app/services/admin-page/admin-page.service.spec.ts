import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { AdminPageService } from './admin-page.service';
import { CommunicationService } from '@app/services/communication/communication.service';
import { GameInfo, GameInfoHttpResponse } from '@common/interfaces';
import { GameMode } from '@common/constants';
import { of, BehaviorSubject } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';

describe('AdminPageService', () => {
    let service: AdminPageService;
    let mockCommunicationService: jasmine.SpyObj<CommunicationService>;
    let gamesSubject: BehaviorSubject<GameInfo[]>;

    const mockGames: GameInfo[] = [
        {
            _id: '0',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            name: 'blabla',
            description: 'Description0',
            size: 'SMALL',
            board: [],
        },
        {
            _id: '1',
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE',
            description: 'AHHHHHHHHHHgfhfghHHH',
            size: 'MEDIUM',
            board: [],
        },
    ];

    const updatedGame: GameInfo = {
        _id: '3',
        gameMode: GameMode.CTF,
        modifDate: new Date(),
        visibility: true,
        name: 'blabla',
        description: 'Description0',
        size: 'SMALL',
        board: [],
    };

    const mockGameInfoHttpResponse: GameInfoHttpResponse = {
        id: '3',
        logs: [],
        visibility: false,
    };

    beforeEach(() => {
        gamesSubject = new BehaviorSubject<GameInfo[]>(mockGames);

        mockCommunicationService = jasmine.createSpyObj('CommunicationService', ['getAllGames', 'updateGame', 'deleteGame']);

        mockCommunicationService.getAllGames.and.returnValue(gamesSubject.asObservable());
        mockCommunicationService.updateGame.and.returnValue(of(mockGameInfoHttpResponse));
        mockCommunicationService.deleteGame.and.returnValue(of(void 0));

        TestBed.configureTestingModule({
            providers: [AdminPageService, { provide: CommunicationService, useValue: mockCommunicationService }, provideHttpClient()],
        });

        service = TestBed.inject(AdminPageService);
    });

    it('should be created', fakeAsync(() => {
        expect(service).toBeTruthy();
        tick();
        expect(mockCommunicationService.getAllGames).toHaveBeenCalled();
    }));

    describe('updateGame', () => {
        it('should call mockCommunicationService.updateGame and reload games on success', fakeAsync(() => {
            service.updateGame(updatedGame);
            tick();

            expect(mockCommunicationService.updateGame).toHaveBeenCalledWith(updatedGame);
            expect(mockCommunicationService.getAllGames).toHaveBeenCalled();
        }));
    });

    describe('deleteGame', () => {
        it('should call mockCommunicationService.deleteGame and reload games on success', fakeAsync(() => {
            service.deleteGame('1');
            tick();

            expect(mockCommunicationService.deleteGame).toHaveBeenCalledWith('1');
            expect(mockCommunicationService.getAllGames).toHaveBeenCalled();
        }));
    });
});
