import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { ChatService } from '@app/services/chat/chat.service';
import { GameLogManagerService } from '@app/services/game-log-manager/game-log-manager.service';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { GameLogEventType } from '@common/constants';
import { GameLogEntry } from '@common/interfaces';
import { BehaviorSubject } from 'rxjs';
import { PlayerChatComponent } from './player-chat.component';

describe('PlayerChatComponent', () => {
    let component: PlayerChatComponent;
    let fixture: ComponentFixture<PlayerChatComponent>;
    let mockChatService: jasmine.SpyObj<ChatService>;
    let mockGameLogService: jasmine.SpyObj<GameLogService>;
    let mockGameLogManagerService: jasmine.SpyObj<GameLogManagerService>;
    let messagesSubject: BehaviorSubject<ChatMessage[]>;
    let logsSubject: BehaviorSubject<GameLogEntry[]>;

    beforeEach(async () => {
        messagesSubject = new BehaviorSubject<ChatMessage[]>([]);
        logsSubject = new BehaviorSubject<GameLogEntry[]>([]);

        mockChatService = jasmine.createSpyObj('ChatService', ['joinGameRoom', 'leaveGameRoom', 'sendMessage'], {
            messages: messagesSubject.asObservable(),
        });

        mockGameLogService = jasmine.createSpyObj('GameLogService',
            ['setPlayerName', 'setLogTabActive', 'setFilter'],
            { logs: logsSubject.asObservable() }
        );

        mockGameLogManagerService = jasmine.createSpyObj('GameLogManagerService',
            ['setCurrentPlayerName']
        );

        await TestBed.configureTestingModule({
            imports: [PlayerChatComponent, FormsModule],
            providers: [
                { provide: ChatService, useValue: mockChatService },
                { provide: GameLogService, useValue: mockGameLogService },
                { provide: GameLogManagerService, useValue: mockGameLogManagerService }
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerChatComponent);
        component = fixture.componentInstance;
        component.gameSessionId = 'game123';
        component.playerName = 'TestPlayer';
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should join game room on init', () => {
        component.ngOnInit();
        expect(mockChatService.joinGameRoom).toHaveBeenCalledWith('game123', 'TestPlayer');
    });

    it('should not join game room if gameSessionId or playerName is missing', () => {
        // Réinitialiser le spy pour ignorer l'appel précédent
        mockChatService.joinGameRoom.calls.reset();

        // Créer un nouveau composant pour ce test spécifique
        const emptyIdFixture = TestBed.createComponent(PlayerChatComponent);
        const emptyIdComponent = emptyIdFixture.componentInstance;
        emptyIdComponent.gameSessionId = '';
        emptyIdComponent.playerName = 'TestPlayer';

        // Déclencher ngOnInit manuellement
        emptyIdComponent.ngOnInit();
        expect(mockChatService.joinGameRoom).not.toHaveBeenCalled();

        // Réinitialiser à nouveau le spy
        mockChatService.joinGameRoom.calls.reset();

        // Tester avec playerName vide
        const emptyNameFixture = TestBed.createComponent(PlayerChatComponent);
        const emptyNameComponent = emptyNameFixture.componentInstance;
        emptyNameComponent.gameSessionId = 'game123';
        emptyNameComponent.playerName = '';

        // Déclencher ngOnInit manuellement
        emptyNameComponent.ngOnInit();
        expect(mockChatService.joinGameRoom).not.toHaveBeenCalled();
    });

    it('should leave game room on destroy', () => {
        component.ngOnDestroy();
        expect(mockChatService.leaveGameRoom).toHaveBeenCalled();
    });

    it('should display messages from the chat service', () => {
        const testMessages: ChatMessage[] = [
            { author: 'Player1', content: 'Hello', timestamp: '10:00:00' },
            { author: 'Player2', content: 'Hi', timestamp: '10:01:00' },
        ];

        // Simuler la réception de messages
        messagesSubject.next(testMessages);
        fixture.detectChanges();

        // Vérifier que les messages sont affichés
        const messageElements = fixture.debugElement.queryAll(By.css('.chat-message'));
        expect(messageElements.length).toBe(2);

        // Vérifier le contenu des messages
        const message1 = messageElements[0].nativeElement.textContent;
        const message2 = messageElements[1].nativeElement.textContent;

        expect(message1).toContain('Player1');
        expect(message1).toContain('Hello');
        expect(message1).toContain('10:00:00');

        expect(message2).toContain('Player2');
        expect(message2).toContain('Hi');
        expect(message2).toContain('10:01:00');
    });

    it('should send message when send button is clicked', () => {
        const messageText = 'Test message';
        component.currentMessage = messageText;
        fixture.detectChanges();

        const sendButton = fixture.debugElement.query(By.css('.chat-button')).nativeElement;
        sendButton.click();

        expect(mockChatService.sendMessage).toHaveBeenCalledWith(messageText);
        expect(component.currentMessage).toBe(''); // Input should be cleared
    });

    it('should not send empty messages', () => {
        component.currentMessage = '   ';
        fixture.detectChanges();

        const sendButton = fixture.debugElement.query(By.css('.chat-button')).nativeElement;
        sendButton.click();

        expect(mockChatService.sendMessage).not.toHaveBeenCalled();
    });

    it('should send message when Enter key is pressed', () => {
        const messageText = 'Test message';
        component.currentMessage = messageText;
        fixture.detectChanges();

        const inputElement = fixture.debugElement.query(By.css('.chat-input')).nativeElement;
        const event = new KeyboardEvent('keyup', { key: 'Enter' });
        inputElement.dispatchEvent(event);

        expect(mockChatService.sendMessage).toHaveBeenCalledWith(messageText);
        expect(component.currentMessage).toBe(''); // Input should be cleared
    });

    it('should not send message when other keys are pressed', () => {
        const messageText = 'Test message';
        component.currentMessage = messageText;
        fixture.detectChanges();

        const inputElement = fixture.debugElement.query(By.css('.chat-input')).nativeElement;
        const event = new KeyboardEvent('keyup', { key: 'a' });
        inputElement.dispatchEvent(event);

        expect(mockChatService.sendMessage).not.toHaveBeenCalled();
        expect(component.currentMessage).toBe(messageText); // Input should not be cleared
    });

    // Tests for lines 47-53 (Game log functionality)
    it('should set player name in game log services on init', () => {
        component.ngOnInit();
        expect(mockGameLogService.setPlayerName).toHaveBeenCalledWith('TestPlayer');
        expect(mockGameLogManagerService.setCurrentPlayerName).toHaveBeenCalledWith('TestPlayer');
    });

    it('should subscribe to game logs', () => {
        const testLogs: GameLogEntry[] = [
            { content: 'Player1 joined the game', timestamp: '10:00:00', eventType: GameLogEventType.PlayerJoin, playersInvolved: ['Player1'] },
            { content: 'Player2 joined the game', timestamp: '10:01:00', eventType: GameLogEventType.PlayerJoin, playersInvolved: ['Player2'] }
        ];

        logsSubject.next(testLogs);
        fixture.detectChanges();

        expect(component.logEntries).toEqual(testLogs);
    });

    // Tests for lines 110-140 (Tab switching, filtering, and timestamp formatting)
    it('should switch tabs correctly', () => {
        // Initial state should be 'chat'
        expect(component.activeTab).toBe('chat');

        // Switch to log tab
        component.switchTab('log');
        expect(component.activeTab).toBe('log');
        expect(mockGameLogService.setLogTabActive).toHaveBeenCalledWith(true);

        // Add some unread messages
        component.unreadMessageCount = 5;

        // Switch back to chat tab
        component.switchTab('chat');
        expect(component.activeTab).toBe('chat');
        expect(mockGameLogService.setLogTabActive).toHaveBeenCalledWith(false);
        expect(component.unreadMessageCount).toBe(0); // Should reset unread count
    });

    it('should count unread messages when new messages arrive while in log tab', () => {
        // Switch to log tab
        component.switchTab('log');
        expect(component.unreadMessageCount).toBe(0);

        // Simulate receiving new messages while in log tab
        const initialMessages: ChatMessage[] = [
            { author: 'Player1', content: 'Hello', timestamp: '10:00:00' }
        ];
        messagesSubject.next(initialMessages);
        fixture.detectChanges();

        // Reset the unread count for this test to ensure predictable results
        component.unreadMessageCount = 0;

        const newMessages: ChatMessage[] = [
            { author: 'Player1', content: 'Hello', timestamp: '10:00:00' },
            { author: 'Player2', content: 'Hi', timestamp: '10:01:00' },
            { author: 'Player3', content: 'Hey', timestamp: '10:02:00' }
        ];
        messagesSubject.next(newMessages);
        fixture.detectChanges();

        // Should have counted 2 new messages (3 - 1 = 2)
        expect(component.unreadMessageCount).toBe(2);
    });

    it('should format badge text correctly', () => {
        component.unreadMessageCount = 5;
        expect(component.unreadBadgeText).toBe('5');

        component.unreadMessageCount = 9;
        expect(component.unreadBadgeText).toBe('9');

        component.unreadMessageCount = 10;
        expect(component.unreadBadgeText).toBe('9+');

        component.unreadMessageCount = 20;
        expect(component.unreadBadgeText).toBe('9+');
    });

    it('should set filter correctly', () => {
        // Initial filter should be 'all'
        expect(component.currentFilter).toBe('all');

        // Set filter to 'player'
        component.setFilter('player');
        expect(component.currentFilter).toBe('player');
        expect(mockGameLogService.setFilter).toHaveBeenCalledWith('player');

        // Set filter back to 'all'
        component.setFilter('all');
        expect(component.currentFilter).toBe('all');
        expect(mockGameLogService.setFilter).toHaveBeenCalledWith('all');
    });

    it('should format timestamp correctly', () => {
        // With valid timestamp
        const validTimestamp = '10:15:30';
        expect(component.formatLogTimestamp(validTimestamp)).toBe('10:15:30');

        // With invalid timestamp format
        const invalidTimestamp = '10:15';
        const result = component.formatLogTimestamp(invalidTimestamp);

        // Should return a time string in format HH:MM:SS
        expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);

        // With undefined timestamp
        const undefinedResult = component.formatLogTimestamp(undefined);
        expect(undefinedResult).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    });
});
