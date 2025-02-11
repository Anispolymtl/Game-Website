import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ItemTileComponent } from '@app/components/item-tile/item-tile.component';
import { BoardService } from '@app/services/board-service/board.service';
import { GameMode, ItemType } from '@common/constants';
import { ItemsContainerComponent } from './items-container.component';

describe('ItemsContainerComponent', () => {
    let component: ItemsContainerComponent;
    let fixture: ComponentFixture<ItemsContainerComponent>;
    let mockBoardService: jasmine.SpyObj<BoardService>;
    describe('when game mode is CTF', () => {
        beforeEach(async () => {
            mockBoardService = jasmine.createSpyObj('BoardService', [], {
                gameMode: GameMode.CTF,
            });

            await TestBed.configureTestingModule({
                imports: [ItemsContainerComponent, ItemTileComponent],
                providers: [{ provide: BoardService, useValue: mockBoardService }],
            }).compileComponents();

            fixture = TestBed.createComponent(ItemsContainerComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should create', () => {
            expect(component).toBeTruthy();
        });

        it('should set isCtf based on game mode', () => {
            expect(component.isCtf).toBeTrue();
        });

        it('should render the correct item groups', () => {
            const GROUP_COUNT = 5;
            const compiled = fixture.nativeElement as HTMLElement;
            expect(compiled.querySelectorAll('.item-group').length).toBe(GROUP_COUNT);
        });

        it('should correctly bind item types to app-item-tile components', () => {
            const compiled = fixture.nativeElement as HTMLElement;
            const itemTiles = compiled.querySelectorAll('app-item-tile');
            expect(itemTiles.length).toBeGreaterThan(0);
        });

        it('should have the correct itemType values', () => {
            expect(component.itemType).toEqual(ItemType);
        });
    });
    describe('when game mode is not CTF', () => {
        beforeEach(async () => {
            mockBoardService = jasmine.createSpyObj('BoardService', [], {
                gameMode: GameMode.NORMAL,
            });

            await TestBed.configureTestingModule({
                imports: [ItemsContainerComponent, ItemTileComponent],
                providers: [{ provide: BoardService, useValue: mockBoardService }],
            }).compileComponents();

            fixture = TestBed.createComponent(ItemsContainerComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should not render CTF group', () => {
            const GROUP_COUNT = 4;
            const compiled = fixture.nativeElement as HTMLElement;
            expect(compiled.querySelectorAll('.item-group').length).toBe(GROUP_COUNT);
        });
    });
});
