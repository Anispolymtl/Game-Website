import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BoardService } from '@app/services/board/board.service';
import { GameMode } from '@common/enums';
import { NewGamePopupComponent } from './new-game-popup.component';

describe('NewGamePopupComponent', () => {
    let component: NewGamePopupComponent;
    let fixture: ComponentFixture<NewGamePopupComponent>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockBoardService: jasmine.SpyObj<BoardService>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        mockBoardService = jasmine.createSpyObj('BoardService', ['loadEmptyGameInfo']);

        await TestBed.configureTestingModule({
            imports: [NewGamePopupComponent],
            providers: [
                { provide: Router, useValue: mockRouter },
                { provide: BoardService, useValue: mockBoardService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(NewGamePopupComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Initial State', () => {
        it('should initialize with default values', () => {
            expect(component.displaySizeText).toBe('');
            expect(component.displayPlayerCountText).toBe('');
            expect(component.displayItemsCountText).toBe('');
            expect(component.size).toBe('SMALL');
            /* eslint-disable @typescript-eslint/no-explicit-any */
            expect((component as any).selectedMode).toBe(GameMode.CTF);
        });
    });

    describe('handleModeSelection', () => {
        it('should set mode to CTF when CTF is selected', () => {
            const event = new Event('change');
            Object.defineProperty(event, 'target', { value: { value: 'CTF' } });

            component.handleModeSelection(event);

            expect((component as any).selectedMode).toBe(GameMode.CTF);
        });

        it('should set mode to NORMAL when Classic is selected', () => {
            const event = new Event('change');
            Object.defineProperty(event, 'target', { value: { value: 'Classique' } });

            component.handleModeSelection(event);
            /* eslint-disable @typescript-eslint/no-explicit-any */
            expect((component as any).selectedMode).toBe(GameMode.NORMAL);
        });
    });

    describe('handleSizeSelection', () => {
        it('should set correct values for SMALL size', () => {
            const event = new Event('change');
            Object.defineProperty(event, 'target', { value: { value: 'SMALL' } });

            component.handleSizeSelection(event);

            expect(component.displaySizeText).toBe('10 x 10');
            expect(component.displayPlayerCountText).toBe('2 joueurs');
            expect(component.displayItemsCountText).toBe('2 items');
            expect(component.size).toBe('SMALL');
        });

        it('should set correct values for MEDIUM size', () => {
            const event = new Event('change');
            Object.defineProperty(event, 'target', { value: { value: 'MEDIUM' } });

            component.handleSizeSelection(event);

            expect(component.displaySizeText).toBe('15 x 15');
            expect(component.displayPlayerCountText).toBe('2 à 4 joueurs');
            expect(component.displayItemsCountText).toBe('4 items');
            expect(component.size).toBe('MEDIUM');
        });

        it('should set correct values for LARGE size', () => {
            const event = new Event('change');
            Object.defineProperty(event, 'target', { value: { value: 'LARGE' } });

            component.handleSizeSelection(event);

            expect(component.displaySizeText).toBe('20 x 20');
            expect(component.displayPlayerCountText).toBe('2 à 6 joueurs');
            expect(component.displayItemsCountText).toBe('6 items');
            expect(component.size).toBe('LARGE');
        });

        it('should not change values for invalid size', () => {
            const event = new Event('change');
            Object.defineProperty(event, 'target', { value: { value: 'INVALID' } });

            const initialSize = component.size;
            component.handleSizeSelection(event);

            expect(component.size).toBe(initialSize);
        });
    });

    describe('handleCancel', () => {
        it('should emit cancelled event with correct value', () => {
            spyOn(component.cancelled, 'emit');

            component.handleCancel();

            expect(component.cancelled.emit).toHaveBeenCalledWith({ isCanceled: true });
        });
    });

    describe('onSubmit', () => {
        it('should prevent default event behavior', () => {
            const event = new Event('submit');
            spyOn(event, 'preventDefault');

            component.onSubmit(event);

            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should load empty board with correct parameters', fakeAsync(() => {
            const event = new Event('submit');
            mockRouter.navigate.and.returnValue(Promise.resolve(true));

            component.onSubmit(event);
            tick();
            /* eslint-disable @typescript-eslint/no-explicit-any */
            expect(mockBoardService.loadEmptyGameInfo).toHaveBeenCalledWith(component.size, (component as any).selectedMode);
        }));

        it('should navigate to edit route on successful board load', fakeAsync(() => {
            const event = new Event('submit');
            mockRouter.navigate.and.returnValue(Promise.resolve(true));

            component.onSubmit(event);
            tick();

            expect(mockRouter.navigate).toHaveBeenCalledWith(['/edit']);
        }));

        it('should call handleCancel on successful navigation', fakeAsync(() => {
            const event = new Event('submit');
            mockRouter.navigate.and.returnValue(Promise.resolve(true));
            spyOn(component, 'handleCancel');

            component.onSubmit(event);
            tick();

            expect(component.handleCancel).toHaveBeenCalled();
        }));

        it('should throw error on navigation failure', fakeAsync(() => {
            const event = new Event('submit');
            mockRouter.navigate.and.returnValue(Promise.resolve(false));
            spyOn(component, 'handleCancel');

            component.onSubmit(event);
            tick();

            expect(mockRouter.navigate).toHaveBeenCalledWith(['/edit']);
            expect(component.handleCancel).not.toHaveBeenCalled();
        }));

        it('should handle router navigation error', fakeAsync(async () => {
            const event = new Event('submit');
            mockRouter.navigate.and.returnValue(Promise.reject('Navigation error'));

            try {
                await component.onSubmit(event);
                fail('Expected onSubmit to throw an error, but it did not.');
            } catch (error) {
                if (error instanceof Error) {
                    expect(error.message).toBe('Error while navigating to board');
                } else {
                    fail(`Expected an Error object but received: ${JSON.stringify(error)}`);
                }
            }
        }));
    });
});
