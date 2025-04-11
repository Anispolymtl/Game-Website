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
        // Créer le spy avec off pour gérer les événements socket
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
        // Simuler que l'utilisateur a rejoint une salle
        service.joinGameRoom('game123', 'PlayerTest');
        socketServiceSpy.emit.calls.reset();

        service.leaveGameRoom();

        expect(socketServiceSpy.emit).toHaveBeenCalledWith(ChatEvents.LeaveGameRoom);
    });

    it('should not leave game room if not in a room', () => {
        // Important: créer un nouveau service pour ce test
        const newService = new ChatService(socketServiceSpy);
        socketServiceSpy.emit.calls.reset();

        newService.leaveGameRoom(); // N'a pas rejoint de salle

        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should send message when calling sendMessage', () => {
        // Simuler que l'utilisateur a rejoint une salle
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
        // Important: créer un nouveau service pour ce test
        const newService = new ChatService(socketServiceSpy);
        socketServiceSpy.emit.calls.reset();

        newService.sendMessage('Test message'); // N'a pas rejoint de salle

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
        let messageCallback: ((messages: ChatMessage[]) => void) | undefined;

        // Capture le callback
        socketServiceSpy.on.and.callFake((event: string, callback: unknown) => {
            if (event === ChatEvents.NewMessage) {
                messageCallback = callback as (messages: ChatMessage[]) => void;
            }
        });

        // Force setupSocketListeners to be called again
        service = new ChatService(socketServiceSpy);

        // Messages test
        const testMessages: ChatMessage[] = [{ author: 'Player1', content: 'Hello', timestamp: '10:00:00' }];

        // S'assure que messageCallback est défini
        expect(messageCallback).toBeDefined();
        if (messageCallback) {
            // Déclenche le callback manuellement
            messageCallback(testMessages);

            // Vérifie l'ajout des messages
            service.messages.subscribe((messages) => {
                expect(messages).toEqual(testMessages);
            });
        }
    });

    it('should clear messages when calling clearMessages', () => {
        // Ajoute des messages via le callback
        let messageCallback: ((messages: ChatMessage[]) => void) | undefined;

        socketServiceSpy.on.and.callFake((event: string, callback: unknown) => {
            if (event === ChatEvents.NewMessage) {
                messageCallback = callback as (messages: ChatMessage[]) => void;
            }
        });

        service = new ChatService(socketServiceSpy);

        // Ajoute un message
        if (messageCallback) {
            messageCallback([{ author: 'Player1', content: 'Hello', timestamp: '10:00:00' }]);

            // Efface les messages
            service.clearMessages();

            // Vérifie
            service.messages.subscribe((messages) => {
                expect(messages).toEqual([]);
            });
        }
    });

    it('should leave current room before joining a different room', () => {
        // First join a room
        const firstRoomId = 'game123';
        const secondRoomId = 'game456';
        const playerName = 'PlayerTest';

        service.joinGameRoom(firstRoomId, playerName);
        socketServiceSpy.emit.calls.reset(); // Reset the spy counter

        // Join a different room
        service.joinGameRoom(secondRoomId, playerName);

        // Should have called leaveGameRoom first, then joinGameRoom
        expect(socketServiceSpy.emit).toHaveBeenCalledTimes(2);
        expect(socketServiceSpy.emit.calls.argsFor(0)).toEqual([ChatEvents.LeaveGameRoom]);
        expect(socketServiceSpy.emit.calls.argsFor(1)).toEqual([
            ChatEvents.JoinGameRoom,
            { gameSessionId: secondRoomId, playerName }
        ]);
    });

    it('should not leave current room when joining the same room', () => {
        const gameRoomId = 'game123';
        const playerName = 'PlayerTest';

        // Join a room first time
        service.joinGameRoom(gameRoomId, playerName);
        socketServiceSpy.emit.calls.reset(); // Reset the spy counter

        // Join the same room again
        service.joinGameRoom(gameRoomId, playerName);

        // Should not have called leaveGameRoom, only one joinGameRoom call
        expect(socketServiceSpy.emit).toHaveBeenCalledTimes(1);
        expect(socketServiceSpy.emit).toHaveBeenCalledWith(
            ChatEvents.JoinGameRoom,
            { gameSessionId: gameRoomId, playerName }
        );
    });
});
