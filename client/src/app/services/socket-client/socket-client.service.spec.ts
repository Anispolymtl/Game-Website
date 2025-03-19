/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SocketClientService } from './socket-client.service';

describe('SocketClientService', () => {
    let service: SocketClientService;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(() => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        TestBed.configureTestingModule({
            providers: [SocketClientService, { provide: Router, useValue: mockRouter }],
        });

        service = TestBed.inject(SocketClientService);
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
        it('should emit joinRoom event', () => {
            const accessCode = '1234';

            const emitSpy = spyOn(service['socket'], 'emit');

            service.joinRoom(accessCode);

            expect(emitSpy).toHaveBeenCalled();
        });

        // it('should reject with error when response is not successful', (done) => {
        //     spyOn(service, 'emit').and.callFake((event, accessCode, callback) => {
        //         if (callback) callback();
        //     });
        //     const mockResponse: JoinRoomResponse = {
        //         success: false,
        //         roomId: '',
        //         error: 'Room not found',
        //     };
        //     service['socket'].emit.and.callFake((event: string, code: string, callback: unknown) => {
        //         if (callback && typeof callback === 'function') {
        //             callback(mockResponse);
        //         }
        //         return service['socket'];
        //     });
        //     service.joinRoom('WRONG123').then(
        //         () => done.fail('Promise should not be resolved'),
        //         (error) => {
        //             expect(error.message).toBe('Room not found');
        //             expect(service['socket'].emit).toHaveBeenCalledWith(SocketEvent.joinRoom, 'WRONG123', jasmine.any(Function));
        //             done();
        //         },
        //     );
        // });
        // it('should reject with timeout error if server does not respond', (done) => {
        //     const errorMessage = 'Invalid room code';

        //     spyOn(service['socket'], 'emit').and.callFake((callback) => {
        //         callback({
        //             success: false,
        //             roomId: '',
        //             error: errorMessage,
        //         });
        //     });
        // });
        // // it('should reject with error if emit throws an exception', (done) => {
        //     service['socket'].emit.and.throwError('Socket error');
        //     service.joinRoom('ERROR123').then(
        //         () => done.fail('Promise should not be resolved'),
        //         (error) => {
        //             expect(error.message).toBe('Failed to connect to server');
        //             done();
        //         },
        //     );
        // });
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
