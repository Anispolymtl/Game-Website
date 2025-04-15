import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InventoryFullPopupComponent } from '@app/components/inventory-full-popup/inventory-full-popup/inventory-full-popup.component';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ItemType } from '@common/enums';
import { Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject } from 'rxjs';
import { PlayerInventoryComponent } from './player-inventory.component';

describe('PlayerInventoryComponent', () => {
    let component: PlayerInventoryComponent;
    let fixture: ComponentFixture<PlayerInventoryComponent>;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;
    let playerServiceSpy: jasmine.SpyObj<PlayerService>;
    let mockCurrentPlayer$: BehaviorSubject<Player>;

    beforeEach(async () => {
        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['on', 'off', 'emit']);

        mockCurrentPlayer$ = new BehaviorSubject<Player>({
            inventory: [ItemType.NONE, ItemType.NONE],
        } as Player);

        playerServiceSpy = jasmine.createSpyObj('PlayerService', ['setCurrentPlayer'], {
            currentPlayer$: mockCurrentPlayer$,
        });

        await TestBed.configureTestingModule({
            imports: [PlayerInventoryComponent, InventoryTileComponent, InventoryFullPopupComponent],
            providers: [
                { provide: SocketClientService, useValue: socketServiceSpy },
                { provide: PlayerService, useValue: playerServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerInventoryComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('onItemRejection', () => {
        it('should set inventoryFull to false and emit itemRejected event', () => {
            const rejectedItem = ItemType.ATTRIBUTE1;
            component.inventoryFull = true;
            component.itemPickedUp = ItemType.ATTRIBUTE2;
            component.itemCoords = { x: 1, y: 2 };

            component.onItemRejection(rejectedItem);

            expect(component.inventoryFull).toBeFalse();
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.ItemRejected, {
                type: ItemType.ATTRIBUTE2,
                coords: { x: 1, y: 2 },
                rejected: rejectedItem,
            });
        });
    });

    describe('inventory full handling', () => {
        it('should handle inventory full event correctly', () => {
            const mockResponse = {
                type: ItemType.ATTRIBUTE1,
                coords: { x: 3, y: 4 },
            };

            const onCall = socketServiceSpy.on.calls.argsFor(0);
            const inventoryFullCallback = onCall[1];

            inventoryFullCallback(mockResponse);

            expect(component.itemPickedUp).toBe(ItemType.ATTRIBUTE1);
            expect(component.itemCoords).toEqual({ x: 3, y: 4 });
            expect(component.inventoryFull).toBeTrue();
        });
    });

    describe('lifecycle hooks', () => {
        it('should subscribe to inventoryFull event on init', () => {
            expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.InventoryFull, jasmine.any(Function));
        });

        it('should unsubscribe from inventoryFull event on destroy', () => {
            component.ngOnDestroy();
            expect(socketServiceSpy.off).toHaveBeenCalledWith(SocketEvent.InventoryFull, jasmine.any(Function));
        });
    });

    describe('turnEndingListener', () => {
        it('should reset inventory state and emit ItemRejected event', () => {
            component.inventoryFull = true;
            component.itemPickedUp = ItemType.ATTRIBUTE1;
            component.itemCoords = { x: 3, y: 4 };

            component['turnEndingListener']();

            expect(component.inventoryFull).toBeFalse();
            expect(component.itemCoords).toEqual({ x: 0, y: 0 });
            expect(Number(component.itemPickedUp)).toBe(Number(ItemType.NONE));

            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.ItemRejected, ItemType.ATTRIBUTE1);
        });

        it('should be registered for both EndTurn and EndGame events', () => {
            const endTurnCalls = socketServiceSpy.on.calls.allArgs().filter((call) => call[0] === SocketEvent.EndTurn);
            const endGameCalls = socketServiceSpy.on.calls.allArgs().filter((call) => call[0] === SocketEvent.EndGame);

            expect(endTurnCalls.length).toBe(1);
            expect(endGameCalls.length).toBe(1);
        });

        it('should unsubscribe from both events on destroy', () => {
            component.ngOnDestroy();

            const endTurnOffCalls = socketServiceSpy.off.calls.allArgs().filter((call) => call[0] === SocketEvent.EndTurn);
            const endGameOffCalls = socketServiceSpy.off.calls.allArgs().filter((call) => call[0] === SocketEvent.EndGame);

            expect(endTurnOffCalls.length).toBe(1);
            expect(endGameOffCalls.length).toBe(1);
        });
    });
});
