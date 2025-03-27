import { TestBed } from '@angular/core/testing';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ChatService } from './chat.service';

describe('ChatService', () => {
    let service: ChatService;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;

    beforeEach(() => {
        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['emit', 'on']);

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

        expect(socketServiceSpy.emit).toHaveBeenCalledWith('joinGameRoom', { gameSessionId: gameRoomId, playerName });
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

        expect(socketServiceSpy.emit).toHaveBeenCalledWith('leaveGameRoom');
    });

    it('should not leave game room if not in a room', () => {
        service.leaveGameRoom(); // N'a pas rejoint de salle

        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should send message when calling sendMessage', () => {
        // Simuler que l'utilisateur a rejoint une salle
        service.joinGameRoom('game123', 'PlayerTest');
        socketServiceSpy.emit.calls.reset();

        const messageContent = 'Test message';
        service.sendMessage(messageContent);

        expect(socketServiceSpy.emit).toHaveBeenCalledWith('chatMessage', {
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
        service.sendMessage('Test message'); // N'a pas rejoint de salle

        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should truncate messages that exceed MAX_MESSAGE_LENGTH', () => {
        service.joinGameRoom('game123', 'PlayerTest');
        socketServiceSpy.emit.calls.reset();

        const longMessage = 'a'.repeat(300); // Message plus long que 200 caractères
        service.sendMessage(longMessage);

        expect(socketServiceSpy.emit).toHaveBeenCalledWith('chatMessage', {
            content: 'a'.repeat(200),
            author: 'PlayerTest',
        });
    });

    it('should add new messages to the list when received', () => {
        // Configuration du mock de socketService.on pour capturer le callback
        socketServiceSpy.on.and.callFake((eventName: string, callback: unknown) => {
            if (eventName === 'newMessage') {
                // Simuler immédiatement la réception d'un message
                const testMessages: ChatMessage[] = [{ author: 'Player1', content: 'Hello', timestamp: '10:00:00' }];
                callback(testMessages);
            }
        });

        // Créer une nouvelle instance du service pour déclencher setupSocketListeners()
        const chatService = new ChatService(socketServiceSpy);

        // Vérifier que le message a bien été ajouté
        chatService.messages.subscribe((messages) => {
            expect(messages.length).toBe(1);
            expect(messages[0]).toEqual({ author: 'Player1', content: 'Hello', timestamp: '10:00:00' });
        });
    });

    it('should clear messages when calling clearMessages', () => {
        // Mock the socket service on method
        let onCallback: (messages: ChatMessage[]) => void = () => {};
        socketServiceSpy.on.and.callFake((event: string, callback: unknown) => {
            if (event === 'newMessage') {
                onCallback = callback;
            }
        });

        // Initialize service to register listeners
        TestBed.inject(ChatService);

        // Add some messages
        onCallback([{ author: 'Player1', content: 'Hello', timestamp: '10:00:00' }]);

        // Clear messages
        service.clearMessages();

        // Verify messages are cleared
        service.messages.subscribe((messages) => {
            expect(messages).toEqual([]);
        });
    });
});
