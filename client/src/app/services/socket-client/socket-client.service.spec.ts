/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SocketClientService } from './socket-client.service';

describe('SocketClientService', () => {
    let service: SocketClientService;
    let mockRouter: jasmine.SpyObj<Router>;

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
