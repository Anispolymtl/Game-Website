import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { of } from 'rxjs';
import { WaitPageComponent } from './wait-page.component';

describe('WaitPageComponent', () => {
    let component: WaitPageComponent;
    let fixture: ComponentFixture<WaitPageComponent>;
    const mockQueryParams = { playerName: 'Test Player', avatar: 'test-avatar.png' };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [WaitPageComponent, FormsModule, RouterLink],
            providers: [
                {
                    provide: ActivatedRoute,
                    useValue: { queryParams: of(mockQueryParams) },
                },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(WaitPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Initialization', () => {
        it('should initialize with query params', () => {
            expect(component.playerName).toBe('Test Player');
            expect(component.avatar).toBe('test-avatar.png');
        });

        it('should add organizer on init', () => {
            expect(component.players.length).toBe(1);
            expect(component.players[0]).toEqual({
                id: 1,
                name: 'Test Player',
                avatar: 'test-avatar.png',
                isOrganizer: true,
            });
        });

        it('should load existing access code from localStorage', () => {
            const mockCode = '1234';
            localStorage.setItem('accessCode', mockCode);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'loadAccessCode');
            component['loadAccessCode']();
            expect(component.accessCode).toBe(mockCode);
            localStorage.removeItem('accessCode');
        });

        it('should generate new access code if none exists', () => {
            const MIN = 1000;
            const MAX = 9999;
            const CODE_LENGTH = 4;
            localStorage.removeItem('accessCode');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'loadAccessCode');
            component['loadAccessCode']();
            expect(component.accessCode).toBeDefined();
            expect(component.accessCode.length).toBe(CODE_LENGTH);
            expect(parseInt(component.accessCode, 10)).toBeGreaterThanOrEqual(MIN);
            expect(parseInt(component.accessCode, 10)).toBeLessThanOrEqual(MAX);
        });
    });

    describe('Player Management', () => {
        it('should add virtual player', () => {
            const initialCount = component.players.length;
            component.addVirtualPlayer();
            expect(component.players.length).toBe(initialCount + 1);
            const addedPlayer = component.players[component.players.length - 1];
            expect(addedPlayer.name).toContain('Joueur Virtuel');
            expect(addedPlayer.isOrganizer).toBeFalse();
        });
    });

    describe('Chat Functionality', () => {
        it('should not add empty messages', () => {
            component.newMessage = '   ';
            component.sendMessage();
            expect(component.messages.length).toBe(0);
        });

        it('should add valid message', () => {
            const testMessage = 'Hello, world!';
            component.newMessage = testMessage;
            component.sendMessage();

            expect(component.messages.length).toBe(1);
            expect(component.messages[0].text).toBe(testMessage);
            expect(component.messages[0].user).toBe('Test Player');
            expect(component.newMessage).toBe('');
        });

        it('should format message time correctly', () => {
            component.newMessage = 'Test message';
            component.sendMessage();

            const timeRegex = /^\d{2}:\d{2}:\d{2}$/;
            expect(timeRegex.test(component.messages[0].time)).toBeTrue();
        });
    });
    describe('Chat Scrolling', () => {
        let mockChatMessages: { scrollTop: number; scrollHeight: number };
        let querySelectorSpy: jasmine.Spy;

        beforeEach(() => {
            mockChatMessages = { scrollTop: 0, scrollHeight: 1000 };
            querySelectorSpy = spyOn(document, 'querySelector').and.callFake((selector: string) => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                return selector === '.chat-messages' ? (mockChatMessages as any) : null;
            });
            jasmine.clock().install();
        });

        afterEach(() => {
            jasmine.clock().uninstall();
        });

        function expectChatToScroll() {
            expect(querySelectorSpy).toHaveBeenCalledWith('.chat-messages');
            expect(mockChatMessages.scrollTop).toBe(mockChatMessages.scrollHeight);
        }

        it('should scroll chat to bottom after sending message', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'scrollToBottom');
            component['scrollToBottom']();
            jasmine.clock().tick(0);
            expectChatToScroll();
        });

        it('should scroll to bottom when sending a new message', () => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'scrollToBottom').and.callThrough();

            component.newMessage = 'Test message';
            component.sendMessage();

            expect(component['scrollToBottom']).toHaveBeenCalled();
            jasmine.clock().tick(0);
            expectChatToScroll();
        });

        it('should handle case when chat container is not found', () => {
            querySelectorSpy.and.returnValue(null);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'scrollToBottom');

            expect(() => {
                component['scrollToBottom']();
                jasmine.clock().tick(0);
            }).not.toThrow();
        });
    });

    describe('Access Code Management', () => {
        it('should save access code to localStorage', () => {
            component.accessCode = '5678';
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'saveAccessCode');
            component['saveAccessCode']();
            expect(localStorage.getItem('accessCode')).toBe('5678');
            localStorage.removeItem('accessCode');
        });

        it('should generate access code within valid range', () => {
            const MIN = 1000;
            const MAX = 9999;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'generateAccessCode');
            component['generateAccessCode']();
            const code = parseInt(component.accessCode, 10);
            expect(code).toBeGreaterThanOrEqual(MIN);
            expect(code).toBeLessThanOrEqual(MAX);
        });
    });
});
