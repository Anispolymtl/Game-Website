import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SERVER_TIMEOUT_DELAY } from '@common/constants';
import { JoinRoomResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { SocketClientService } from './socket-client.service';

// @ts-ignore: disable strict checking of 'any' types for this file
/* eslint-disable @typescript-eslint/no-explicit-any */

describe('SocketClientService', () => {
    let service: SocketClientService;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockSocket: any;
    let originalSocketIo: any;
    let sessionStorageGetItemSpy: jasmine.Spy;
    let sessionStorageSetItemSpy: jasmine.Spy;
    let sessionStorageRemoveItemSpy: jasmine.Spy;
    const BONUS_DELAY = 100;

    beforeEach(() => {
        mockSocket = {
            id: 'mock-socket-id',
            connected: true,
            connect: jasmine.createSpy('connect'),
            disconnect: jasmine.createSpy('disconnect'),
            on: jasmine.createSpy('on'),
            off: jasmine.createSpy('off'),
            emit: jasmine.createSpy('emit'),
        };

        originalSocketIo = (window as any).io;
        (window as any).io = jasmine.createSpy('io').and.returnValue(mockSocket);

        mockRouter = jasmine.createSpyObj('Router', ['navigate']);

        sessionStorageGetItemSpy = spyOn(sessionStorage, 'getItem').and.returnValue(null);
        sessionStorageSetItemSpy = spyOn(sessionStorage, 'setItem');
        sessionStorageRemoveItemSpy = spyOn(sessionStorage, 'removeItem');

        TestBed.configureTestingModule({
            providers: [SocketClientService, { provide: Router, useValue: mockRouter }],
        });

        service = TestBed.inject(SocketClientService);

        (service as any).socket = mockSocket;
    });

    afterEach(() => {
        (window as any).io = originalSocketIo;
    });

    describe('constructor', () => {
        it('should connect to socket.io server and check for refresh', () => {
            expect(sessionStorage.getItem).toHaveBeenCalledWith('pageRefreshing');
        });

        it('should navigate to home if page was refreshed', () => {
            const localRouter = jasmine.createSpyObj('Router', ['navigate']);

            sessionStorageGetItemSpy.and.returnValue('true');

            new SocketClientService(localRouter);

            expect(sessionStorageRemoveItemSpy).toHaveBeenCalledWith('pageRefreshing');

            expect(localRouter.navigate).toHaveBeenCalledWith(['/home']);
        });
    });

    describe('getClientId', () => {
        it('should return the socket id', () => {
            expect(service.getClientId).toBe('mock-socket-id');
        });
    });

    describe('setRefreshFlag', () => {
        it('should set the refresh flag in sessionStorage', () => {
            service.setRefreshFlag();
            expect(sessionStorageSetItemSpy).toHaveBeenCalledWith('pageRefreshing', 'true');
        });
    });

    describe('joinRoom', () => {
        let originalTimeout: number;

        beforeEach(() => {
            originalTimeout = jasmine.DEFAULT_TIMEOUT_INTERVAL;
            jasmine.DEFAULT_TIMEOUT_INTERVAL = 10000;
        });

        afterEach(() => {
            jasmine.DEFAULT_TIMEOUT_INTERVAL = originalTimeout;
        });

        it('should resolve with success response when joining room succeeds', (done) => {
            const mockResponse: JoinRoomResponse = { success: true, roomId: '123', error: '' };

            mockSocket.emit.and.callFake((event: string, code: string, callback: (response: JoinRoomResponse) => void) => {
                callback(mockResponse);
            });

            service.joinRoom('ABC123').then((result) => {
                expect(mockSocket.emit).toHaveBeenCalledWith(SocketEvent.joinRoom, 'ABC123', jasmine.any(Function));

                expect(result).toEqual(mockResponse);
                done();
            });
        });

        it('should resolve with failure response when joining room fails', (done) => {
            const mockResponse: JoinRoomResponse = { success: false, roomId: '', error: 'Room not found' };

            mockSocket.emit.and.callFake((event: string, code: string, callback: (response: JoinRoomResponse) => void) => {
                callback(mockResponse);
            });

            service.joinRoom('INVALID').then((result) => {
                expect(result).toEqual(mockResponse);
                done();
            });
        });

        it('should reject when server connection times out', (done) => {
            jasmine.clock().install();
            jasmine.clock().mockDate(new Date());

            const promise = service.joinRoom('TIMEOUT');

            jasmine.clock().tick(SERVER_TIMEOUT_DELAY + BONUS_DELAY);

            promise.catch((error) => {
                expect(error.message).toBe('Server connection timeout - no response received');
                done();
            });
        });

        it('should reject when emit throws an error', (done) => {
            mockSocket.emit.and.throwError('Socket error');

            service.joinRoom('ERROR').catch((error) => {
                expect(error.message).toBe('Failed to connect to server');
                done();
            });
        });

        afterEach(() => {
            jasmine.clock().uninstall();
        });
    });

    describe('connect', () => {
        it('should create a new socket if one does not exist', () => {
            (service as any).socket = undefined;

            service.connect();

            expect((service as any).socket).toBeDefined();

            (service as any).socket = mockSocket;
        });

        it('should reconnect an existing socket if not connected', () => {
            mockSocket.connected = false;

            service.connect();

            expect(mockSocket.connect).toHaveBeenCalled();

            mockSocket.connected = true;
        });

        it('should not reconnect if socket is already connected', () => {
            service.connect();

            expect(mockSocket.connect).not.toHaveBeenCalled();
        });
    });

    describe('disconnect', () => {
        it('should disconnect socket if connected', () => {
            service.disconnect();

            expect(mockSocket.disconnect).toHaveBeenCalled();
        });

        it('should not attempt to disconnect if not connected', () => {
            mockSocket.connected = false;

            service.disconnect();

            expect(mockSocket.disconnect).not.toHaveBeenCalled();

            mockSocket.connected = true;
        });
    });

    describe('on', () => {
        it('should register an event handler on the socket', () => {
            /* eslint-disable-next-line  @typescript-eslint/no-empty-function */
            const mockHandler = () => {};

            service.on('test-event', mockHandler);

            expect(mockSocket.on).toHaveBeenCalledWith('test-event', mockHandler);
        });

        it('should not register an event handler if socket does not exist', () => {
            (service as any).socket = undefined;

            const mockHandler = jasmine.createSpy('handler');

            service.on('test-event', mockHandler);

            expect(mockSocket.on).not.toHaveBeenCalled();

            (service as any).socket = mockSocket;
        });
    });

    describe('off', () => {
        it('should remove an event handler from the socket', () => {
            const mockHandler = jasmine.createSpy('handler');

            service.off('test-event', mockHandler);

            expect(mockSocket.off).toHaveBeenCalledWith('test-event', mockHandler);
        });

        it('should not remove an event handler if socket does not exist', () => {
            (service as any).socket = undefined;

            const mockHandler = jasmine.createSpy('handler');

            service.off('test-event', mockHandler);

            expect(mockSocket.off).not.toHaveBeenCalled();

            (service as any).socket = mockSocket;
        });
    });

    describe('emit', () => {
        it('should emit an event with data and callback if socket is connected', () => {
            const mockData = { test: 'data' };
            const mockCallback = jasmine.createSpy('callback');

            service.emit('test-event', mockData, mockCallback);

            expect(mockSocket.emit).toHaveBeenCalledWith('test-event', mockData, mockCallback);
        });

        it('should emit an event with only data if no callback provided', () => {
            const mockData = { test: 'data' };

            service.emit('test-event', mockData);

            expect(mockSocket.emit).toHaveBeenCalledWith('test-event', mockData);
        });

        it('should emit an event with only callback if no data provided', () => {
            const mockCallback = jasmine.createSpy('callback');

            service.emit('test-event', undefined, mockCallback);

            expect(mockSocket.emit).toHaveBeenCalledWith('test-event', mockCallback);
        });

        it('should not emit if socket is not connected', () => {
            mockSocket.connected = false;

            service.emit('test-event', { test: 'data' });

            expect(mockSocket.emit).not.toHaveBeenCalled();

            mockSocket.connected = true;
        });
    });

    describe('private isConnected method', () => {
        it('should return true if socket exists and is connected', () => {
            expect((service as any).isConnected()).toBeTrue();
        });

        it('should return false if socket does not exist', () => {
            (service as any).socket = undefined;

            expect((service as any).isConnected()).toBeFalsy();

            (service as any).socket = mockSocket;
        });

        it('should return false if socket exists but is not connected', () => {
            mockSocket.connected = false;

            expect((service as any).isConnected()).toBeFalse();

            mockSocket.connected = true;
        });
    });
});
