// import { TestBed } from '@angular/core/testing';
// import { SERVER_TIMEOUT_DELAY, SERVER_URL } from '@common/constants';
// import { JoinRoomResponse } from '@common/interfaces';
// import { SocketEvent } from '@common/socket-events';
// import { io, Socket } from 'socket.io-client';
// import { SocketClientService } from './socket-client.service';

// describe('SocketClientService', () => {
//     let service: SocketClientService;
//     let mockSocket: jasmine.SpyObj<Socket>;

//     beforeEach(() => {
//         mockSocket = jasmine.createSpyObj('service.socket', ['on', 'off', 'emit', 'disconnect']);
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         spyOn<any>(io, 'io').and.returnValue(mockSocket);
//         Object.defineProperty(mockSocket, 'id', { value: 'mock-socket-id' });
//         Object.defineProperty(mockSocket, 'connected', { value: true, writable: true });

//         TestBed.configureTestingModule({
//             providers: [SocketClientService],
//         });

//         service = TestBed.inject(SocketClientService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should initialize socket connection on construction', () => {
//         expect(service.connect).toHaveBeenCalled();
//     });

//     describe('getClientId', () => {
//         it('should return the socket id', () => {
//             expect(service.getClientId).toBe('mock-socket-id');
//         });
//     });

//     describe('joinRoom', () => {
//         it('should emit joinRoom event and resolve with response on success', (done) => {
//             const mockResponse: JoinRoomResponse = {
//                 success: true,
//                 roomId: 'room-123',
//                 error: '',
//             };

//             // Setup emit to call the callback with success response
//             mockSocket.emit.and.callFake((event: string, code: string, callback: unknown) => {
//                 if (callback && typeof callback === 'function') {
//                     callback(mockResponse);
//                 }
//                 return mockSocket;
//             });

//             service.joinRoom('ABC123').then((result) => {
//                 expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvent.joinRoom, 'ABC123', jasmine.any(Function));
//                 expect(result).toEqual(mockResponse);
//                 done();
//             });
//         });

//         it('should reject with error when response is not successful', (done) => {
//             const mockResponse: JoinRoomResponse = {
//                 success: false,
//                 roomId: '',
//                 error: 'Room not found',
//             };

//             // Setup emit to call the callback with error response
//             mockSocket.emit.and.callFake((event: string, code: string, callback: unknown) => {
//                 if (callback && typeof callback === 'function') {
//                     callback(mockResponse);
//                 }
//                 return mockSocket;
//             });

//             service.joinRoom('WRONG123').then(
//                 () => done.fail('Promise should not be resolved'),
//                 (error) => {
//                     expect(error.message).toBe('Room not found');
//                     expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvent.joinRoom, 'WRONG123', jasmine.any(Function));
//                     done();
//                 },
//             );
//         });

//         it('should reject with timeout error if server does not respond', (done) => {
//             const SERVER_TIMEOUT_BUFFER = 100;
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             mockSocket.emit.and.returnValue(mockSocket as any);

//             jasmine.clock().install();

//             service.joinRoom('TIMEOUT123').then(
//                 () => done.fail('Promise should not be resolved'),
//                 (error) => {
//                     expect(error.message).toBe('Server connection timeout - no response received');
//                     done();
//                 },
//             );

//             // Advance time to trigger timeout
//             jasmine.clock().tick(SERVER_TIMEOUT_DELAY + SERVER_TIMEOUT_BUFFER);
//             jasmine.clock().uninstall();
//         });

//         it('should reject with error if emit throws an exception', (done) => {
//             // Setup emit to throw an error
//             mockSocket.emit.and.throwError('Socket error');

//             service.joinRoom('ERROR123').then(
//                 () => done.fail('Promise should not be resolved'),
//                 (error) => {
//                     expect(error.message).toBe('Failed to connect to server');
//                     done();
//                 },
//             );
//         });
//     });

//     describe('connect', () => {
//         it('should create a new socket connection if not connected', () => {
//             mockSocket.connect.calls.reset();

//             // Simulate disconnected state
//             Object.defineProperty(mockSocket, 'connected', { value: false });

//             service.connect();

//             expect(io).toHaveBeenCalledWith(SERVER_URL, {
//                 transports: ['websocket'],
//                 upgrade: false,
//                 reconnection: true,
//                 forceNew: false,
//             });
//         });

//         it('should not create a new socket if already connected', () => {
//             // Reset previous calls to createSocket
//             mockSocket.connect.calls.reset();

//             // Ensure connected is true
//             Object.defineProperty(mockSocket, 'connected', { value: true });

//             service.connect();

//             // Should not call createSocket() again
//             expect(io).not.toHaveBeenCalled();
//         });
//     });

//     describe('disconnect', () => {
//         it('should disconnect socket if connected', () => {
//             Object.defineProperty(mockSocket, 'connected', { value: true });

//             service.disconnect();

//             expect(mockSocket.disconnect).toHaveBeenCalled();
//         });

//         it('should not try to disconnect if not connected', () => {
//             Object.defineProperty(mockSocket, 'connected', { value: false });

//             service.disconnect();

//             expect(mockSocket.disconnect).not.toHaveBeenCalled();
//         });
//     });

//     describe('on', () => {
//         it('should register event listener on socket', () => {
//             const testCallback = () => void 0;

//             service.on('test-event', testCallback);

//             expect(mockSocket.on).toHaveBeenCalledWith('test-event', testCallback);
//         });
//     });

//     describe('off', () => {
//         it('should remove event listener from socket', () => {
//             const testCallback = () => void 0;

//             service.off('test-event', testCallback);

//             expect(mockSocket.off).toHaveBeenCalledWith('test-event', testCallback);
//         });
//     });

//     describe('emit', () => {
//         it('should emit event with data if connected', () => {
//             Object.defineProperty(mockSocket, 'connected', { value: true });
//             const testData = { test: 'data' };

//             service.emit('test-event', testData);

//             expect(mockSocket.emit).toHaveBeenCalledWith('test-event', testData);
//         });

//         it('should emit event with data and callback if connected', () => {
//             Object.defineProperty(mockSocket, 'connected', { value: true });
//             const testData = { test: 'data' };
//             const testCallback = () => void 0;

//             service.emit('test-event', testData, testCallback);

//             expect(mockSocket.emit).toHaveBeenCalledWith('test-event', testData, testCallback);
//         });

//         it('should emit event with callback only if connected', () => {
//             Object.defineProperty(mockSocket, 'connected', { value: true });
//             const testCallback = () => void 0;

//             service.emit('test-event', undefined, testCallback);

//             expect(mockSocket.emit).toHaveBeenCalledWith('test-event', testCallback);
//         });

//         it('should not emit if not connected', () => {
//             Object.defineProperty(mockSocket, 'connected', { value: false });

//             service.emit('test-event', { test: 'data' });

//             expect(mockSocket.emit).not.toHaveBeenCalled();
//         });
//     });

//     // The isConnected tests need to be updated since it's a private method
//     // We can test it indirectly through the public methods that use it
//     describe('isConnected', () => {
//         it('should consider socket connected when connected property is true', () => {
//             // Reset emit calls
//             mockSocket.emit.calls.reset();

//             // Set connected to true
//             Object.defineProperty(mockSocket, 'connected', { value: true });

//             // Try to emit to see if isConnected returns true
//             service.emit('test-event', {});

//             // Should have emitted if isConnected returned true
//             expect(mockSocket.emit).toHaveBeenCalled();
//         });

//         it('should consider socket not connected when connected property is false', () => {
//             // Reset emit calls
//             mockSocket.emit.calls.reset();

//             // Set connected to false
//             Object.defineProperty(mockSocket, 'connected', { value: false });

//             // Try to emit to see if isConnected returns false
//             service.emit('test-event', {});

//             // Should not have emitted if isConnected returned false
//             expect(mockSocket.emit).not.toHaveBeenCalled();
//         });
//     });
// });
