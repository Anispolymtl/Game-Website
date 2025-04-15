import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { ChatService } from '@app/services/chat/chat.service';
import { GameLogManagerService } from '@app/services/game-log-manager/game-log-manager.service';
import { GameLogService } from '@app/services/game-logs/gamelog.service';
import { ActiveTab, ChatFilter, GameLogEventType } from '@common/enums';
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

        mockGameLogService = jasmine.createSpyObj('GameLogService', ['setPlayerName', 'setLogTabActive', 'setFilter'], {
            logs: logsSubject.asObservable(),
        });

        mockGameLogManagerService = jasmine.createSpyObj('GameLogManagerService', ['setCurrentPlayerName']);

        await TestBed.configureTestingModule({
            imports: [PlayerChatComponent, FormsModule],
            providers: [
                { provide: ChatService, useValue: mockChatService },
                { provide: GameLogService, useValue: mockGameLogService },
                { provide: GameLogManagerService, useValue: mockGameLogManagerService },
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
        mockChatService.joinGameRoom.calls.reset();

        const emptyIdFixture = TestBed.createComponent(PlayerChatComponent);
        const emptyIdComponent = emptyIdFixture.componentInstance;
        emptyIdComponent.gameSessionId = '';
        emptyIdComponent.playerName = 'TestPlayer';

        emptyIdComponent.ngOnInit();
        expect(mockChatService.joinGameRoom).not.toHaveBeenCalled();

        mockChatService.joinGameRoom.calls.reset();

        const emptyNameFixture = TestBed.createComponent(PlayerChatComponent);
        const emptyNameComponent = emptyNameFixture.componentInstance;
        emptyNameComponent.gameSessionId = 'game123';
        emptyNameComponent.playerName = '';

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

        messagesSubject.next(testMessages);
        fixture.detectChanges();

        const messageElements = fixture.debugElement.queryAll(By.css('.chat-message'));
        expect(messageElements.length).toBe(2);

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
    });

    it('should not send message when other keys are pressed', () => {
        const messageText = 'Test message';
        component.currentMessage = messageText;
        fixture.detectChanges();

        const inputElement = fixture.debugElement.query(By.css('.chat-input')).nativeElement;
        const event = new KeyboardEvent('keyup', { key: 'a' });
        inputElement.dispatchEvent(event);

        expect(mockChatService.sendMessage).not.toHaveBeenCalled();
    });

    it('should set player name in game log services on init', () => {
        component.ngOnInit();
        expect(mockGameLogService.setPlayerName).toHaveBeenCalledWith('TestPlayer');
        expect(mockGameLogManagerService.setCurrentPlayerName).toHaveBeenCalledWith('TestPlayer');
    });

    it('should subscribe to game logs', () => {
        const testLogs: GameLogEntry[] = [
            { content: 'Player1 joined the game', timestamp: '10:00:00', eventType: GameLogEventType.PlayerJoin, playersInvolved: ['Player1'] },
            { content: 'Player2 joined the game', timestamp: '10:01:00', eventType: GameLogEventType.PlayerJoin, playersInvolved: ['Player2'] },
        ];

        logsSubject.next(testLogs);
        fixture.detectChanges();

        expect(component.logEntries).toEqual(testLogs);
    });

    it('should switch tabs correctly', () => {
        expect(component.activeTab).toBe(ActiveTab.CHAT);

        component.switchTab(ActiveTab.LOG);
        expect(component.activeTab).toBe(ActiveTab.LOG);
        expect(mockGameLogService.setLogTabActive).toHaveBeenCalledWith(true);

        component.unreadMessageCount = 5;

        component.switchTab(ActiveTab.CHAT);
        expect(component.activeTab).toBe(ActiveTab.CHAT);
        expect(mockGameLogService.setLogTabActive).toHaveBeenCalledWith(false);
    });

    it('should count unread messages when new messages arrive while in log tab', () => {
        component.switchTab(ActiveTab.LOG);
        expect(component.unreadMessageCount).toBe(0);

        const initialMessages: ChatMessage[] = [{ author: 'Player1', content: 'Hello', timestamp: '10:00:00' }];
        messagesSubject.next(initialMessages);
        fixture.detectChanges();

        component.unreadMessageCount = 0;

        const newMessages: ChatMessage[] = [
            { author: 'Player1', content: 'Hello', timestamp: '10:00:00' },
            { author: 'Player2', content: 'Hi', timestamp: '10:01:00' },
            { author: 'Player3', content: 'Hey', timestamp: '10:02:00' },
        ];
        messagesSubject.next(newMessages);
        fixture.detectChanges();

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
        expect(component.currentFilter).toBe(ChatFilter.ALL);

        component.setFilter(ChatFilter.PLAYER);
        expect(component.currentFilter).toBe(ChatFilter.PLAYER);
        expect(mockGameLogService.setFilter).toHaveBeenCalledWith(ChatFilter.PLAYER);

        component.setFilter(ChatFilter.ALL);
        expect(component.currentFilter).toBe(ChatFilter.ALL);
        expect(mockGameLogService.setFilter).toHaveBeenCalledWith(ChatFilter.ALL);
    });

    it('should format timestamp correctly', () => {
        const validTimestamp = '10:15:30';
        expect(component.formatLogTimestamp(validTimestamp)).toBe('10:15:30');

        const invalidTimestamp = '10:15';
        const result = component.formatLogTimestamp(invalidTimestamp);

        expect(result).toMatch(/^\d{2}:\d{2}:\d{2}$/);

        const undefinedResult = component.formatLogTimestamp(undefined);
        expect(undefinedResult).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    });
});
