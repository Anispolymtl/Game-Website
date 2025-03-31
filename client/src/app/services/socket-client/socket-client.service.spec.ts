/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-console */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SERVER_TIMEOUT_DELAY } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SocketClientService } from './socket-client.service';

describe('SocketClientService', () => {
    let service: SocketClientService;
    let mockRouter: jasmine.SpyObj<Router>;
    // Sauvegarde de la fonction io originale
    let originalIo: any;
    const CALLBACK_TIMEOUT = 10;
    const CLOCK_ADVANCE = 100; // Temps à avancer pour déclencher le timeout

    beforeEach(() => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);

        // Mock io avant d'instancier le service
        originalIo = (window as any).io;
        (window as any).io = jasmine.createSpy('io').and.returnValue({
            id: 'mock-socket-id',
            on: jasmine.createSpy('on'),
            emit: jasmine.createSpy('emit'),
            off: jasmine.createSpy('off'),
            disconnect: jasmine.createSpy('disconnect'),
            connected: false,
        });

        TestBed.configureTestingModule({
            providers: [SocketClientService, { provide: Router, useValue: mockRouter }],
        });

        service = TestBed.inject(SocketClientService);
    });

    afterEach(() => {
        // Restaurer io
        (window as any).io = originalIo;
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
        it('should emit joinRoom event with valid parameters', () => {
            const accessCode = '1234';
            const emitSpy = spyOn(service['socket'], 'emit').and.callThrough();

            service.joinRoom(accessCode);

            expect(emitSpy).toHaveBeenCalledWith(SocketEvent.joinRoom, accessCode, jasmine.any(Function));
        });

        it('should not proceed with null parameters', () => {
            const emitSpy = spyOn(service['socket'], 'emit').and.callThrough();

            service.joinRoom(null);

            expect(emitSpy).toHaveBeenCalledWith(SocketEvent.joinRoom, null, jasmine.any(Function));
        });

        it('should resolve when response is successful', (done) => {
            const mockResponse: JoinRoomResponse = {
                success: true,
                roomId: 'room123',
                error: '',
            };

            spyOn(service['socket'], 'emit').and.callFake((_event: string, _code: string, callback: any) => {
                if (callback && typeof callback === 'function') {
                    setTimeout(() => callback(mockResponse), CALLBACK_TIMEOUT);
                }
                return service['socket'];
            });

            service.joinRoom('VALID123').then(
                (response) => {
                    expect(response).toEqual(mockResponse);
                    expect(service['socket'].emit).toHaveBeenCalledWith(SocketEvent.joinRoom, 'VALID123', jasmine.any(Function));
                    done();
                },
                () => done.fail('Promise should not be rejected'),
            );
        });

        it('should reject with error when response is not successful', (done) => {
            const mockResponse: JoinRoomResponse = {
                success: false,
                roomId: '',
                error: 'Room not found',
            };

            spyOn(service['socket'], 'emit').and.callFake((_event: string, _code: string, callback: any) => {
                if (callback && typeof callback === 'function') {
                    setTimeout(() => callback(mockResponse), CALLBACK_TIMEOUT);
                }
                return service['socket'];
            });

            service.joinRoom('WRONG123').then(
                () => done.fail('Promise should not be resolved'),
                (error) => {
                    expect(error.message).toBe('Room not found');
                    expect(service['socket'].emit).toHaveBeenCalledWith(SocketEvent.joinRoom, 'WRONG123', jasmine.any(Function));
                    done();
                },
            );
        });

        it('should reject with timeout error if server does not respond', (done) => {
            jasmine.clock().install();

            spyOn(service['socket'], 'emit').and.callFake(() => {
                // Ne jamais appeler le callback pour simuler un serveur qui ne répond pas
                return service['socket'];
            });

            const promise = service.joinRoom('TIMEOUT123');

            // Avancer manuellement le temps pour déclencher le timeout
            jasmine.clock().tick(SERVER_TIMEOUT_DELAY + CLOCK_ADVANCE);

            promise.then(
                () => {
                    jasmine.clock().uninstall();
                    done.fail('Promise should not be resolved');
                },
                (error) => {
                    expect(error.message).toBe('Server connection timeout - no response received');
                    jasmine.clock().uninstall();
                    done();
                },
            );
        });

        it('should reject with error if emit throws an exception', (done) => {
            spyOn(service['socket'], 'emit').and.throwError('Socket error');
            spyOn(window, 'clearTimeout');

            service.joinRoom('ERROR123').then(
                () => done.fail('Promise should not be resolved'),
                (error) => {
                    expect(error.message).toBe('Failed to connect to server');
                    expect(window.clearTimeout).toHaveBeenCalled();
                    done();
                },
            );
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
        // Mock sessionStorage
        const originalSessionStorage = window.sessionStorage;
        const mockSessionStorage = {
            setItem: jasmine.createSpy('setItem'),
            getItem: jasmine.createSpy('getItem'),
            removeItem: jasmine.createSpy('removeItem'),
            clear: jasmine.createSpy('clear'),
            length: 0,
            key: () => null,
        };

        Object.defineProperty(window, 'sessionStorage', {
            value: mockSessionStorage,
            writable: true,
        });

        service.setRefreshFlag();

        expect(mockSessionStorage.setItem).toHaveBeenCalledWith('pageRefreshing', 'true');

        // Restaurer le sessionStorage original
        Object.defineProperty(window, 'sessionStorage', {
            value: originalSessionStorage,
            writable: true,
        });
    });

    describe('emit', () => {
        it('should emit event with data and callback if connected', () => {
            service['socket']['connected'] = true;
            const testData = { test: 'data' };
            const testCallback = jasmine.createSpy('callback');
            spyOn(service['socket'], 'emit');
            service.emit('test-event', testData, testCallback);
            expect(service['socket'].emit).toHaveBeenCalledWith('test-event', testData, testCallback);
        });

        it('should not emit event if socket is not connected', () => {
            service['socket']['connected'] = false;
            const testData = { test: 'data' };
            const testCallback = jasmine.createSpy('callback');
            spyOn(service['socket'], 'emit');
            spyOn(console, 'error');

            service.emit('test-event', testData, testCallback);

            expect(service['socket'].emit).not.toHaveBeenCalled();
            expect(console.error).toHaveBeenCalled();
        });

        it('should filter out undefined data or callback', () => {
            service['socket']['connected'] = true;
            spyOn(service['socket'], 'emit');

            service.emit('test-event');

            expect(service['socket'].emit).toHaveBeenCalledWith('test-event');
        });

        it('should filter out undefined callback but include data', () => {
            service['socket']['connected'] = true;
            spyOn(service['socket'], 'emit');

            service.emit('test-event', 'test-data');

            expect(service['socket'].emit).toHaveBeenCalledWith('test-event', 'test-data');
        });

        it('should filter out undefined data but include callback', () => {
            service['socket']['connected'] = true;
            spyOn(service['socket'], 'emit');
            const callback = jasmine.createSpy('callback');

            service.emit('test-event', undefined, callback);

            expect(service['socket'].emit).toHaveBeenCalledWith('test-event', callback);
        });
    });

    describe('on', () => {
        it('should register listener for event', () => {
            spyOn(service['socket'], 'on');
            spyOn(console, 'log');
            const mockAction = jasmine.createSpy('mockAction');

            service.on('test-event', mockAction);

            expect(service['socket'].on).toHaveBeenCalledWith('test-event', jasmine.any(Function));
            expect(console.log).toHaveBeenCalled();
        });

        it('should execute action when event is received', () => {
            const mockData = { test: 'data' };
            let capturedCallback: any;

            spyOn(service['socket'], 'on').and.callFake((event: string, callback: any) => {
                capturedCallback = callback;
                return service['socket'];
            });

            const mockAction = jasmine.createSpy('mockAction');
            service.on('test-event', mockAction);

            // Simuler la réception d'un événement
            capturedCallback(mockData);

            expect(mockAction).toHaveBeenCalledWith(mockData);
        });

        it('should handle case when socket is not available', () => {
            service['socket'] = undefined as any;
            const mockAction = jasmine.createSpy('mockAction');

            // Aucune erreur ne devrait être lancée
            service.on('test-event', mockAction);

            expect(mockAction).not.toHaveBeenCalled();
        });
    });

    describe('off', () => {
        it('should remove specific listener for event if action is provided', () => {
            spyOn(service['socket'], 'off');
            spyOn(console, 'log');
            const mockAction = jasmine.createSpy('mockAction');

            service.off('test-event', mockAction);

            expect(service['socket'].off).toHaveBeenCalledWith('test-event', mockAction);
            expect(console.log).toHaveBeenCalled();
        });

        it('should remove all listeners for event if no action is provided', () => {
            spyOn(service['socket'], 'off');

            service.off('test-event');

            expect(service['socket'].off).toHaveBeenCalledWith('test-event');
        });

        it('should handle case when socket is not available', () => {
            service['socket'] = undefined as any;
            const mockAction = jasmine.createSpy('mockAction');

            // Aucune erreur ne devrait être lancée
            service.off('test-event', mockAction);

            // Pas besoin d'assertions, nous vérifions simplement qu'aucune erreur n'est lancée
        });
    });

    describe('connect', () => {
        it('should establish connection if not connected', () => {
            // Spy sur isConnected pour tester la branche if (!this.isConnected())
            spyOn<any>(service, 'isConnected').and.returnValue(false);

            // Mock window.io directement
            const ioSpy = jasmine.createSpy('io').and.returnValue({});
            (window as any).io = ioSpy;

            service.connect();

            expect(ioSpy).toHaveBeenCalled();
        });

        it('should not establish new connection if already connected', () => {
            // Mock le socket.io
            spyOn(service as any, 'isConnected').and.returnValue(true);
            const ioSpy = jasmine.createSpy('io');
            (window as any).io = ioSpy;

            service.connect();

            expect(ioSpy).not.toHaveBeenCalled();
        });
    });

    describe('checkForRefresh', () => {
        let originalStorage: Storage;

        beforeEach(() => {
            originalStorage = window.sessionStorage;
            Object.defineProperty(window, 'sessionStorage', {
                value: {
                    getItem: jasmine.createSpy('getItem'),
                    removeItem: jasmine.createSpy('removeItem'),
                    setItem: jasmine.createSpy('setItem'),
                    clear: jasmine.createSpy('clear'),
                    length: 0,
                    key: () => null,
                },
                writable: true,
            });
        });

        afterEach(() => {
            Object.defineProperty(window, 'sessionStorage', {
                value: originalStorage,
                writable: true,
            });
        });

        it('should navigate to home if page is refreshing', () => {
            (window.sessionStorage.getItem as jasmine.Spy).and.returnValue('true');

            service['checkForRefresh']();

            expect(window.sessionStorage.getItem).toHaveBeenCalledWith('pageRefreshing');
            expect(window.sessionStorage.removeItem).toHaveBeenCalledWith('pageRefreshing');
            expect(mockRouter.navigate).toHaveBeenCalledWith(['/home']);
        });

        it('should not navigate if page is not refreshing', () => {
            (window.sessionStorage.getItem as jasmine.Spy).and.returnValue(null);
            mockRouter.navigate.calls.reset();

            service['checkForRefresh']();

            expect(window.sessionStorage.getItem).toHaveBeenCalledWith('pageRefreshing');
            expect(window.sessionStorage.removeItem).not.toHaveBeenCalled();
            expect(mockRouter.navigate).not.toHaveBeenCalled();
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

        it('should consider socket not connected when socket is not defined', () => {
            // Force le socket à undefined
            service['socket'] = undefined as any;

            const isConnected = service['isConnected']();

            expect(isConnected).toBeFalse();
        });
    });
});
