import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { ChatMessage } from '@app/interfaces/chat/chat-message.interface';
import { ChatService } from '@app/services/chat/chat.service';
import { BehaviorSubject } from 'rxjs';
import { PlayerChatComponent } from './player-chat.component';

describe('PlayerChatComponent', () => {
    let component: PlayerChatComponent;
    let fixture: ComponentFixture<PlayerChatComponent>;
    let mockChatService: jasmine.SpyObj<ChatService>;
    let messagesSubject: BehaviorSubject<ChatMessage[]>;

    beforeEach(async () => {
        messagesSubject = new BehaviorSubject<ChatMessage[]>([]);
        mockChatService = jasmine.createSpyObj('ChatService', ['joinGameRoom', 'leaveGameRoom', 'sendMessage'], {
            messages: messagesSubject.asObservable(),
        });

        await TestBed.configureTestingModule({
            imports: [PlayerChatComponent, FormsModule],
            providers: [{ provide: ChatService, useValue: mockChatService }],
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
});
