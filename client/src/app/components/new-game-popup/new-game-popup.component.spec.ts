import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BoardService } from '@app/services/board/board.service';
import { GameMode } from '@common/enums';
import { NewGamePopupComponent } from './new-game-popup.component';
// Disable any typescrip check for the privates attributes testing.
/* eslint-disable @typescript-eslint/no-explicit-any */

describe('NewGamePopupComponent', () => {
    let component: NewGamePopupComponent;
    let fixture: ComponentFixture<NewGamePopupComponent>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockBoardService: jasmine.SpyObj<BoardService>;
    let event: Event;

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
            expect(component.boardSize).toBe('SMALL');
            expect(component.boardSelectedMode).toBe(GameMode.CTF);
        });
    });

    describe('handleModeSelection', () => {
        beforeEach(async () => {
            event = new Event('change');
        });
        it('should set mode to CTF when CTF is selected', () => {
            Object.defineProperty(event, 'target', { value: { value: 'CTF' } });

            component.handleModeSelection(event);

            expect(component.boardSelectedMode).toBe(GameMode.CTF);
        });

        it('should set mode to NORMAL when Classic is selected', () => {
            Object.defineProperty(event, 'target', { value: { value: 'Classique' } });

            component.handleModeSelection(event);
            expect(component.boardSelectedMode).toBe(GameMode.NORMAL);
        });
    });

    describe('handleSizeSelection', () => {
        beforeEach(async () => {
            event = new Event('change');
        });
        it('should set correct values for SMALL size', () => {
            Object.defineProperty(event, 'target', { value: { value: 'SMALL' } });

            component.handleSizeSelection(event);

            expect(component.displaySizeText).toBe('10 x 10');
            expect(component.displayPlayerCountText).toBe('2 joueurs');
            expect(component.displayItemsCountText).toBe('2 items');
            expect(component.boardSize).toBe('SMALL');
        });

        it('should set correct values for MEDIUM size', () => {
            Object.defineProperty(event, 'target', { value: { value: 'MEDIUM' } });

            component.handleSizeSelection(event);

            expect(component.displaySizeText).toBe('15 x 15');
            expect(component.displayPlayerCountText).toBe('2 à 4 joueurs');
            expect(component.displayItemsCountText).toBe('4 items');
            expect(component.boardSize).toBe('MEDIUM');
        });

        it('should set correct values for LARGE size', () => {
            Object.defineProperty(event, 'target', { value: { value: 'LARGE' } });

            component.handleSizeSelection(event);

            expect(component.displaySizeText).toBe('20 x 20');
            expect(component.displayPlayerCountText).toBe('2 à 6 joueurs');
            expect(component.displayItemsCountText).toBe('6 items');
            expect(component.boardSize).toBe('LARGE');
        });

        it('should not change values for invalid size', () => {
            Object.defineProperty(event, 'target', { value: { value: 'INVALID' } });

            const initialSize = component.boardSize;
            component.handleSizeSelection(event);

            expect(component.boardSize).toBe(initialSize);
        });
    });

    describe('handleCancel', () => {
        it('should emit cancelled event with correct value', () => {
            spyOn(component.cancelled, 'emit');

            component.handleCancel();

            expect(component.cancelled.emit).toHaveBeenCalledWith(true);
        });
    });

    describe('onSubmit', () => {
        beforeEach(async () => {
            event = new Event('submit');
        });
        it('should prevent default event behavior', () => {
            spyOn(event, 'preventDefault');

            component.onSubmit(event);

            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should load empty board with correct parameters', fakeAsync(() => {
            mockRouter.navigate.and.returnValue(Promise.resolve(true));

            component.onSubmit(event);
            tick();
            expect(mockBoardService.loadEmptyGameInfo).toHaveBeenCalledWith(component.boardSize, component.boardSelectedMode);
        }));

        it('should navigate to edit route on successful board load', fakeAsync(() => {
            mockRouter.navigate.and.returnValue(Promise.resolve(true));

            component.onSubmit(event);
            tick();

            expect(mockRouter.navigate).toHaveBeenCalledWith(['/edit']);
        }));

        it('should call handleCancel on successful navigation', fakeAsync(() => {
            mockRouter.navigate.and.returnValue(Promise.resolve(true));
            spyOn(component, 'handleCancel');

            component.onSubmit(event);
            tick();

            expect(component.handleCancel).toHaveBeenCalled();
        }));

        it('should throw error on navigation failure', fakeAsync(() => {
            mockRouter.navigate.and.returnValue(Promise.resolve(false));
            spyOn(component, 'handleCancel');

            component.onSubmit(event);
            tick();

            expect(mockRouter.navigate).toHaveBeenCalledWith(['/edit']);
            expect(component.handleCancel).not.toHaveBeenCalled();
        }));

        it('should handle router navigation error', fakeAsync(async () => {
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
