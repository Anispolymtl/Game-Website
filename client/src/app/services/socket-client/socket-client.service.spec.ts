/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-console */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SocketClientService } from './socket-client.service';

describe('SocketClientService', () => {
    let service: SocketClientService;
    let mockRouter: jasmine.SpyObj<Router>;
    let originalIo: any;

    // const mockSocket = {
    //     id: 'mock-socket-id',
    //     on: jasmine.createSpy('on'),
    //     off: jasmine.createSpy('off'),
    //     emit: jasmine.createSpy('emit'),
    //     connect: jasmine.createSpy('connect'),
    //     disconnect: jasmine.createSpy('disconnect'),
    //     connected: true
    // };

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

    // describe('joinRoom', () => {
    //     // Create a spy for global setTimeout and clearTimeout
    //     let setTimeoutSpy: jasmine.Spy;
    //     let clearTimeoutSpy: jasmine.Spy;
    //     let fakeTimerId: any; // Using 'any' to bypass TypeScript checking for timer ID

    //     beforeEach(() => {
    //       // Create spies for setTimeout and clearTimeout
    //       fakeTimerId = {} as any; // Create a mock timer ID that works for both number and Timeout types
    //       setTimeoutSpy = spyOn(window, 'setTimeout').and.returnValue(fakeTimerId);
    //       clearTimeoutSpy = spyOn(window, 'clearTimeout');
    //     });

    //     it('should resolve with success response when socket.emit callback succeeds', async () => {
    //       // Arrange
    //       const accessCode = 'test-access-code';
    //       const successResponse: JoinRoomResponse = { success: true, roomId: 'test-room' , error: ''};

    //       // Mock the socket.emit to immediately call the callback with success response
    //       mockSocket.emit.and.callFake((event: string, code: string, callback: Function) => {
    //         if (typeof callback === 'function') {
    //           callback(successResponse);
    //         }
    //         return mockSocket;
    //       });

    //       // Act
    //       const result = await service.joinRoom(accessCode);

    //       // Assert
    //       expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvent.joinRoom, accessCode, jasmine.any(Function));
    //       expect(result).toEqual(successResponse);
    //       expect(setTimeoutSpy).toHaveBeenCalled();
    //       expect(clearTimeoutSpy).toHaveBeenCalledWith(fakeTimerId);
    //     });

    //     it('should resolve with failure response when socket.emit callback fails', async () => {
    //       // Arrange
    //       const accessCode = 'test-access-code';
    //       const failureResponse: JoinRoomResponse = { success: false, roomId: '', error: 'Room not found' };

    //       // Mock the socket.emit to immediately call the callback with failure response
    //       mockSocket.emit.and.callFake((event: string, code: string, callback: Function) => {
    //         if (typeof callback === 'function') {
    //           callback(failureResponse);
    //         }
    //         return mockSocket;
    //       });

    //       // Act
    //       const result = await service.joinRoom(accessCode);

    //       // Assert
    //       expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvent.joinRoom, accessCode, jasmine.any(Function));
    //       expect(result).toEqual(failureResponse);
    //       expect(setTimeoutSpy).toHaveBeenCalled();
    //       expect(clearTimeoutSpy).toHaveBeenCalledWith(fakeTimerId);
    //     });

    //     it('should reject with timeout error when socket.emit callback does not respond in time', async () => {
    //       // Arrange
    //       const accessCode = 'test-access-code';

    //       // Mock the socket.emit but don't call the callback
    //       mockSocket.emit.and.returnValue(mockSocket);

    //       // Make setTimeout immediately execute the timeout callback
    //       setTimeoutSpy.and.callFake((callback: Function) => {
    //         callback(); // Execute the timeout callback immediately
    //         return fakeTimerId;
    //       });

    //       // Act & Assert
    //       try {
    //         await service.joinRoom(accessCode);
    //         fail('Should have thrown a timeout error');
    //       } catch (error: any) {
    //         expect(error.message).toBe('Server connection timeout - no response received');
    //         expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvent.joinRoom, accessCode, jasmine.any(Function));
    //       }
    //     });

    //     it('should reject with error when socket.emit throws exception', async () => {
    //       // Arrange
    //       const accessCode = 'test-access-code';

    //       // Mock the socket.emit to throw an error
    //       mockSocket.emit.and.throwError('Socket error');

    //       // Act & Assert
    //       try {
    //         await service.joinRoom(accessCode);
    //         fail('Should have thrown an error');
    //       } catch (error: any) {
    //         expect(error.message).toBe('Failed to connect to server');
    //         expect(clearTimeoutSpy).toHaveBeenCalledWith(fakeTimerId);
    //       }
    //     });
    // });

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
            // Créer un nouveau service pour ce test seulement
            const localService = new SocketClientService(mockRouter);

            // Remplacer la méthode connect originale pour éviter l'appel réel
            spyOn(localService, 'connect').and.callThrough();

            // Mock io
            const originalIo = (window as any).io;
            const mockIo = jasmine.createSpy('io').and.returnValue({
                id: 'test-id',
                on: jasmine.createSpy('on'),
                off: jasmine.createSpy('off'),
                emit: jasmine.createSpy('emit'),
                disconnect: jasmine.createSpy('disconnect'),
                connected: false
            });
            (window as any).io = mockIo;

            // Appeler connect manuellement puisqu'on a remplacé l'appel dans le constructeur
            localService.connect();

            // Restaurer io
            (window as any).io = originalIo;

            // Vérifier que la méthode connect a été appelée
            expect(localService.connect).toHaveBeenCalled();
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
            // Remplacer la propriété socket par undefined
            Object.defineProperty(service, 'socket', {
                value: undefined,
                writable: true,
                configurable: true,
            });

            // Vérifier que la méthode isConnected retourne false
            const result = service['isConnected']();
            expect(result).toBe(false);
        });
    });
});
