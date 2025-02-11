import { TestBed } from '@angular/core/testing';

import { Board } from '@app/classes/board';
import { GameMode } from '@common/constants';
import { CommunicationService } from '../communication-service/communication.service';
import { GenericObjectGeneratorService } from '../generic-object-generator/generic-object-generator.service';
import { ItemStateService } from '../item-state/item-state.service';
import { BoardService } from './board.service';
import { Observable, of } from 'rxjs';

describe('BoardService', () => {
    let service: BoardService;

    let mockCommunicationService: jasmine.SpyObj<CommunicationService>;
    let mockItemStateService: jasmine.SpyObj<ItemStateService>;
    let mockGenericObjectGeneratorService: jasmine.SpyObj<GenericObjectGeneratorService>;
    let mockBoard: jasmine.SpyObj<Board>;

    beforeEach(() => {
        mockCommunicationService = jasmine.createSpyObj('CommunicationService', ['uploadImage', 'updateGame', 'saveGame']);
        mockItemStateService = jasmine.createSpyObj('ItemStateService', ['initialize', 'loadItems']);
        mockGenericObjectGeneratorService = jasmine.createSpyObj('GenericObjectGeneratorService', ['cloneGameInfo', 'getGenericGameinfo']);
        mockBoard = jasmine.createSpyObj('Board', ['updateTileItem', 'updateTileType', 'getObservable', 'getTileType', 'getTileItem', 'loadBoard']);

        TestBed.configureTestingModule({
            providers: [
                { provide: CommunicationService, useValue: mockCommunicationService },
                { provide: ItemStateService, useValue: mockItemStateService },
                { provide: GenericObjectGeneratorService, useValue: mockGenericObjectGeneratorService },
            ],
        });
        service = TestBed.inject(BoardService);

        service.gameInfo = { _id: '', name: '', visibility: false, description: '', board: [], gameMode: GameMode.NORMAL, modifDate: new Date(), size: 'SMALL' };
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should set game ID', () => {
        service.setGameId('123');
        expect(service.gameInfo._id).toBe('123');
    });

    it('should trigger screenshot event', () => {
        const screenshotSpy = jasmine.createSpy();
        service.getScreenshotObservable().subscribe(screenshotSpy);
        service.screenshotBoard();
        expect(screenshotSpy).toHaveBeenCalled();
    });

    it('should upload an image', () => {
        const blob = new Blob(['test']);
        mockCommunicationService.uploadImage.and.returnValue(new Observable<void>);

        service.uploadImage(blob).subscribe((result) => {
            expect(result).toBeTrue();
        });

        expect(mockCommunicationService.uploadImage).toHaveBeenCalled();
    });

    it('should save game info when game has ID', () => {
        service.gameInfo = { _id: '123', name: '', description: '', board: [], gameMode: GameMode.Classic, modifDate: new Date(), size: 'Small' };
        mockCommunicationService.updateGame.and.returnValue({ success: true });

        service.saveGameInfo('New Name', 'New Desc').subscribe((response) => {
            expect(response.success).toBeTrue();
        });

        expect(mockCommunicationService.updateGame).toHaveBeenCalled();
    });
    it('should save game info when game has no ID', () => {
        service.gameInfo = { _id: '', name: '', description: '', board: [], gameMode: GameMode.Classic, modifDate: new Date(), size: 'Small' };
        mockCommunicationService.saveGame.and.returnValue(of({ success: true }));

        service.saveGameInfo('New Name', 'New Desc').subscribe((response) => {
            expect(response.success).toBeTrue();
        });

        expect(mockCommunicationService.saveGame).toHaveBeenCalled();
    });
});
