import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SocketClientService } from './socket-client.service';

describe('SocketClientService', () => {
    let service: SocketClientService;
    let mockRouter: jasmine.SpyObj<Router>;
    // Définir le type Timer au lieu de NodeJS.Timeout
    let fakeTimerId: ReturnType<typeof setTimeout>;

    beforeEach(() => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        TestBed.configureTestingModule({
            providers: [SocketClientService, { provide: Router, useValue: mockRouter }],
        });

        service = TestBed.inject(SocketClientService);
        // Ajouter un commentaire pour justifier la fonction vide
        fakeTimerId = setTimeout(() => {
            // Cette fonction est intentionnellement vide car elle est utilisée uniquement pour le typage
        }, 0);
        clearTimeout(fakeTimerId);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getClientId', () => {
        it('should return the socket id', () => {
            service['socket'].id = 'mock-socket-id';
            expect(service.getClientId).toBe('mock-socket-id');
        });
    });

    describe('joinRoom', () => {
        let setTimeoutSpy: jasmine.Spy;
        let clearTimeoutSpy: jasmine.Spy;

        beforeEach(() => {
            setTimeoutSpy = spyOn(window, 'setTimeout').and.returnValue(fakeTimerId);
            clearTimeoutSpy = spyOn(window, 'clearTimeout');
        });

        it('should resolve with success response when socket.emit succeeds', async () => {
            const successResponse: JoinRoomResponse = { success: true, roomId: 'test-room', error: '' };
            const emitSpy = spyOn(service['socket'], 'emit').and.callFake((event, code, callback) => {
                callback(successResponse);
                return service['socket'];
            });

            const result = await service.joinRoom('test-code');

            expect(result).toEqual(successResponse);
            expect(emitSpy).toHaveBeenCalledWith(SocketEvent.joinRoom, 'test-code', jasmine.any(Function));
            expect(clearTimeoutSpy).toHaveBeenCalledWith(fakeTimerId);
        });

        it('should resolve with failure response when socket.emit returns failure', async () => {
            const failureResponse: JoinRoomResponse = { success: false, roomId: '', error: 'Room not found' };
            spyOn(service['socket'], 'emit').and.callFake((event, code, callback) => {
                callback(failureResponse);
                return service['socket'];
            });

            const result = await service.joinRoom('invalid-code');

            expect(result).toEqual(failureResponse);
            expect(clearTimeoutSpy).toHaveBeenCalledWith(fakeTimerId);
        });

        it('should reject with timeout error when no response received', async () => {
            spyOn(service['socket'], 'emit').and.callFake(() => service['socket']);
            setTimeoutSpy.and.callFake((callback) => {
                callback();
                return fakeTimerId;
            });

            await expectAsync(service.joinRoom('test-code')).toBeRejectedWithError('Server connection timeout - no response received');
        });

        it('should reject with connection error when socket.emit throws', async () => {
            spyOn(service['socket'], 'emit').and.throwError('Socket error');

            await expectAsync(service.joinRoom('test-code')).toBeRejectedWithError('Failed to connect to server');
            expect(clearTimeoutSpy).toHaveBeenCalledWith(fakeTimerId);
        });

        it('should handle null access code', async () => {
            const successResponse: JoinRoomResponse = { success: true, roomId: 'test-room', error: '' };
            spyOn(service['socket'], 'emit').and.callFake((event, code, callback) => {
                callback(successResponse);
                return service['socket'];
            });

            const result = await service.joinRoom(null);

            expect(result).toEqual(successResponse);
        });
    });

    describe('disconnect', () => {
        it('should disconnect socket if connected', () => {
            const disconnectSpy = spyOn(service['socket'], 'disconnect');

            service['socket']['connected'] = true;
            service.disconnect();
            expect(disconnectSpy).toHaveBeenCalled();
        });

        it('should not try to disconnect if not connected', () => {
            const disconnectSpy = spyOn(service['socket'], 'disconnect');

            service['socket']['connected'] = false;
            service.disconnect();
            expect(disconnectSpy).not.toHaveBeenCalled();
        });
    });

    it('should set refresh flag correctly', () => {
        service.setRefreshFlag();

        const result = sessionStorage.getItem('pageRefreshing');
        expect(result).toEqual('true');
    });

    describe('emit', () => {
        it('should emit event with data and callback if connected', () => {
            service['socket']['connected'] = true;
            const testData = { test: 'data' };
            const testCallback = () => void 0;
            spyOn(service['socket'], 'emit');
            service.emit('test-event', testData, testCallback);
            expect(service['socket'].emit).toHaveBeenCalledWith('test-event', testData, testCallback);
        });
    });

    describe('isConnected', () => {
        it('should consider socket connected when connected property is true', () => {
            service['socket']['connected'] = true;

            const isConnected = service['isConnected']();

            expect(isConnected).toBeTrue();
        });

        it('should consider socket not connected when connected property is false', () => {
            service['socket']['connected'] = false;

            const isConnected = service['isConnected']();

            expect(isConnected).toBeFalse();
        });
    });
});
