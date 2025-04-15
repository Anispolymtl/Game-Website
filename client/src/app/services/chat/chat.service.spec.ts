import { TestBed } from '@angular/core/testing';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ChatEvents } from '@common/socket-events';
import { ChatService } from './chat.service';

describe('ChatService', () => {
    let service: ChatService;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;
    const MAX_MESSAGE_LENGTH = 200;
    const EXTRA_LENGTH_FOR_TEST = 100;

    beforeEach(() => {
        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['emit', 'on', 'off']);

        TestBed.configureTestingModule({
            providers: [ChatService, { provide: SocketClientService, useValue: socketServiceSpy }],
        });

        service = TestBed.inject(ChatService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should join game room when calling joinGameRoom', () => {
        const gameRoomId = 'game123';
        const playerName = 'PlayerTest';

        service.joinGameRoom(gameRoomId, playerName);

        expect(socketServiceSpy.emit).toHaveBeenCalledWith(ChatEvents.JoinGameRoom, { gameSessionId: gameRoomId, playerName });
    });

    it('should not join game room if gameRoomId or playerName is missing', () => {
        service.joinGameRoom('', 'PlayerTest');
        expect(socketServiceSpy.emit).not.toHaveBeenCalled();

        service.joinGameRoom('game123', '');
        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should leave game room when calling leaveGameRoom', () => {
        service.joinGameRoom('game123', 'PlayerTest');
        socketServiceSpy.emit.calls.reset();

        service.leaveGameRoom();

        expect(socketServiceSpy.emit).toHaveBeenCalledWith(ChatEvents.LeaveGameRoom);
    });

    it('should not leave game room if not in a room', () => {
        service['_gameRoomId'] = null;
        service['_playerName'] = null;
        socketServiceSpy.emit.calls.reset();

        service.leaveGameRoom();

        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should send message when calling sendMessage', () => {
        service.joinGameRoom('game123', 'PlayerTest');
        socketServiceSpy.emit.calls.reset();

        const messageContent = 'Test message';
        service.sendMessage(messageContent);

        expect(socketServiceSpy.emit).toHaveBeenCalledWith(ChatEvents.ChatMessage, {
            content: messageContent,
            author: 'PlayerTest',
        });
    });

    it('should not send empty messages', () => {
        service.joinGameRoom('game123', 'PlayerTest');
        socketServiceSpy.emit.calls.reset();

        service.sendMessage('');
        expect(socketServiceSpy.emit).not.toHaveBeenCalled();

        service.sendMessage('   ');
        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should not send message if not in a room', () => {
        service['_gameRoomId'] = null;
        service['_playerName'] = null;
        socketServiceSpy.emit.calls.reset();

        service.sendMessage('Test message');

        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should not send message if content becomes empty after trimming and length limiting', () => {
        service['_gameRoomId'] = 'game123';
        service['_playerName'] = 'PlayerTest';
        socketServiceSpy.emit.calls.reset();

        const messageWithOnlyWhitespace = '    ';

        const trimSpy = spyOn(String.prototype, 'trim').and.callThrough();

        service.sendMessage(messageWithOnlyWhitespace);

        expect(trimSpy).toHaveBeenCalled();

        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should truncate messages that exceed MAX_MESSAGE_LENGTH', () => {
        service.joinGameRoom('game123', 'PlayerTest');
        socketServiceSpy.emit.calls.reset();

        const LONG_MESSAGE_LENGTH = MAX_MESSAGE_LENGTH + EXTRA_LENGTH_FOR_TEST;
        const longMessage = 'a'.repeat(LONG_MESSAGE_LENGTH);
        service.sendMessage(longMessage);

        expect(socketServiceSpy.emit).toHaveBeenCalledWith(ChatEvents.ChatMessage, {
            content: 'a'.repeat(MAX_MESSAGE_LENGTH),
            author: 'PlayerTest',
        });
    });

    it('should add new messages to the list when received', () => {
        const testMessages: ChatMessage[] = [{ author: 'Player1', content: 'Hello', timestamp: '10:00:00' }];

        service['newMessageListener'](testMessages);

        service.messages.subscribe((messages) => {
            expect(messages).toEqual(testMessages);
        });
    });

    it('should not update messages when newMessageListener receives non-array or empty array', () => {
        const initialMessages = [{ author: 'Player1', content: 'Initial message', timestamp: '10:00:00' }];
        service['_messages$'].next(initialMessages);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        service['newMessageListener'](null as any);

        let currentMessages: ChatMessage[] = [];
        service.messages.subscribe((msgs) => (currentMessages = msgs)).unsubscribe();
        expect(currentMessages).toEqual(initialMessages);

        service['newMessageListener']([]);

        service.messages.subscribe((msgs) => (currentMessages = msgs)).unsubscribe();
        expect(currentMessages).toEqual(initialMessages);
    });

    it('should leave current room before joining a different room', () => {
        const firstRoomId = 'game123';
        const secondRoomId = 'game456';
        const playerName = 'PlayerTest';

        service.joinGameRoom(firstRoomId, playerName);
        socketServiceSpy.emit.calls.reset();

        service.joinGameRoom(secondRoomId, playerName);

        expect(socketServiceSpy.emit).toHaveBeenCalledTimes(2);
        expect(socketServiceSpy.emit.calls.argsFor(0)).toEqual([ChatEvents.LeaveGameRoom]);
        expect(socketServiceSpy.emit.calls.argsFor(1)).toEqual([ChatEvents.JoinGameRoom, { gameSessionId: secondRoomId, playerName }]);
    });

    it('should not leave current room when joining the same room', () => {
        const gameRoomId = 'game123';
        const playerName = 'PlayerTest';

        service.joinGameRoom(gameRoomId, playerName);
        socketServiceSpy.emit.calls.reset();

        service.joinGameRoom(gameRoomId, playerName);

        expect(socketServiceSpy.emit).toHaveBeenCalledTimes(1);
        expect(socketServiceSpy.emit).toHaveBeenCalledWith(ChatEvents.JoinGameRoom, { gameSessionId: gameRoomId, playerName });
    });
});
