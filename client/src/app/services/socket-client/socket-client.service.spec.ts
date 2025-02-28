import { TestBed } from '@angular/core/testing';
import { SocketClientService } from './socket-client.service';
import * as ioSpy from 'socket.io-client';
import { Socket } from 'socket.io-client';
import { SERVER_URL } from '@common/constants';

describe('SocketClientService', () => {
    let service: SocketClientService;
    let fakeSocket: jasmine.SpyObj<Socket>;

    beforeEach(() => {
        fakeSocket = jasmine.createSpyObj('Socket', ['emit', 'on', 'disconnect']);
        // preparing testing envrionnement, we are creating a new Service with a SPy instance of socket instead of the real socket
        TestBed.configureTestingModule({ providers: [SocketClientService] });
        service = TestBed.inject(SocketClientService);

        spyOn(service, 'connect').and.callFake(() => {
            Object.defineProperty(service, 'socket', { value: fakeSocket });
            Object.defineProperty(service, 'isConnected', { value: true });
        });
    });
    it('should create the socket when not yet connected', () => {
        service.connect();
        expect(ioSpy).toHaveBeenCalledOnceWith(SERVER_URL, { transports: ['websocket'] });
        expect(service['isConnected']).toBeTrue();
    });

    it('should call emit on joinRoom', () => {
        service.connect();
        service.joinRoom('9999');
        expect(fakeSocket.emit).toHaveBeenCalled();
    });

    it('should call emit correctly when connected', () => {
        service.connect();
        service.emit('testEvent', 'testData');
        expect(fakeSocket.emit).toHaveBeenCalledWith('testEvent', 'testData');
    });
    it('should call on correctly when connected', () => {
        service.connect();
        const callback = jasmine.createSpy('callback');
        service.on('testEvent', callback);
        expect(fakeSocket.on).toHaveBeenCalledWith('testEvent', callback);
    });

    it('should call disconnect correctly when connected', () => {
        service.connect();
        service.disconnect();
        expect(fakeSocket.disconnect).toHaveBeenCalled();
    });

    it('should not call emit if not connected', () => {
        service.emit('testEvent', 'data');
        expect(fakeSocket.emit).not.toHaveBeenCalled();
    });

    it('should not call on if not connected', () => {
        const callback = jasmine.createSpy('callback');
        service.on('testEvent', callback);
        expect(fakeSocket.on).not.toHaveBeenCalled();
    });

    it('should not call disconnect if not connected', () => {
        service.disconnect();
        expect(fakeSocket.disconnect).not.toHaveBeenCalled();
    });
});
