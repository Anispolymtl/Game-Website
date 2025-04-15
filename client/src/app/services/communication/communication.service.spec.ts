import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_GAME_URL, API_URL_TEMP } from '@common/constants';
import { GameMode } from '@common/enums';
import { GameInfo, GameInfoHttpResponse } from '@common/interfaces';
import { CommunicationService } from './communication.service';

describe('CommunicationService', () => {
    let service: CommunicationService;
    let httpMock: HttpTestingController;
    const errorNumber = 404;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [CommunicationService, provideHttpClient(), provideHttpClientTesting()],
        });

        service = TestBed.inject(CommunicationService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should upload an image', () => {
        const dummyFile = new File(['content'], 'test.png', { type: 'image/png' });

        service.uploadImage(dummyFile).subscribe((response) => {
            expect(response).toBeNull();
        });

        const req = httpMock.expectOne(`${API_URL_TEMP}/preview`);
        expect(req.request.method).toBe('POST');
        expect(req.request.body instanceof FormData).toBeTruthy();
        req.flush(null);
    });

    it('should save a game', () => {
        const mockGame: GameInfo = {
            name: 'Test Game',
            description: 'A test game',
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            size: 'MEDIUM',
            board: [],
        };

        const mockResponse: GameInfoHttpResponse = { id: '123', logs: [], visibility: false };

        service.saveGame(mockGame).subscribe((response) => {
            expect(response).toEqual(mockResponse);
        });

        const req = httpMock.expectOne(API_GAME_URL);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual(mockGame);
        req.flush(mockResponse);
    });

    it('should update a game', () => {
        const mockGame: GameInfo = {
            name: 'Updated Game',
            description: 'Updated description',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: false,
            size: 'LARGE',
            board: [],
        };

        const mockResponse: GameInfoHttpResponse = { id: '123', logs: [], visibility: false };

        service.updateGame(mockGame).subscribe((response) => {
            expect(response).toEqual(mockResponse);
        });

        const req = httpMock.expectOne(API_GAME_URL);
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual(mockGame);
        req.flush(mockResponse);
    });

    it('should get all games', () => {
        const mockGames: GameInfo[] = [
            { name: 'Game 1', description: 'Desc 1', gameMode: GameMode.NORMAL, modifDate: new Date(), visibility: true, size: 'SMALL', board: [] },
            { name: 'Game 2', description: 'Desc 2', gameMode: GameMode.CTF, modifDate: new Date(), visibility: false, size: 'MEDIUM', board: [] },
        ];

        service.getAllGames(false).subscribe((response) => {
            expect(response.length).toBe(2);
            expect(response).toEqual(mockGames);
        });

        const req = httpMock.expectOne(`${API_GAME_URL}?visibilityParsing=false`);
        expect(req.request.method).toBe('GET');
        req.flush(mockGames);
    });

    it('should throw an error when the server returns an error in getAllGames', () => {
        service.getAllGames(true).subscribe({
            next: () => {
                fail('Expected error, but got a response');
            },
            error: (error) => {
                expect(error.message).toContain('Error fetching all games from the server:');
            },
        });
        const req = httpMock.expectOne(`${API_GAME_URL}?visibilityParsing=true`);
        expect(req.request.method).toBe('GET');
        req.error(new ErrorEvent('Network error'));
    });

    it('should delete a game by ID', () => {
        service.deleteGame('123').subscribe((response) => {
            expect(response).toBeNull();
        });

        const req = httpMock.expectOne(`${API_GAME_URL}/123`);
        expect(req.request.method).toBe('DELETE');
        req.flush(null);
    });

    it('should handle errors correctly in getGame', (done) => {
        const errorMessage = 'Game not found';
        const testId = '999';

        service.getGame(testId).subscribe({
            complete: () => {
                fail('Should have failed with 404 error');
                done();
            },
            next: () => {
                fail('Should have failed with 404 error');
                done();
            },
            error: (error: HttpErrorResponse) => {
                expect(error.status).toBe(errorNumber);
                expect(error.error).toBe(errorMessage);
                done();
            },
        });

        const req = httpMock.expectOne(`${API_GAME_URL}/${testId}`);
        req.flush(errorMessage, { status: 404, statusText: 'Not Found' });
    });

    it('should get a game by ID', () => {
        const mockGame: GameInfo = {
            _id: '123',
            name: 'Test Game',
            description: 'A test game',
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
            size: 'MEDIUM',
            board: [],
        };

        service.getGame('123').subscribe((response) => {
            expect(response).toEqual(mockGame);
        });

        const req = httpMock.expectOne(`${API_GAME_URL}/123`);
        expect(req.request.method).toBe('GET');
        req.flush(mockGame);
    });

    it('should handle errors correctly in deleteGame', (done) => {
        const testId = '999';

        service.deleteGame(testId).subscribe({
            complete: () => {
                fail('Should have failed with 404 error');
                done();
            },
            next: () => {
                fail('Should have failed with 404 error');
                done();
            },
            error: (error: Error) => {
                expect(error.message).toContain(`Error Deleting the game: ${testId}`);
                done();
            },
        });

        const req = httpMock.expectOne(`${API_GAME_URL}/${testId}`);
        expect(req.request.method).toBe('DELETE');

        req.flush(null, { status: 404, statusText: 'Not Found' });
    });
});
