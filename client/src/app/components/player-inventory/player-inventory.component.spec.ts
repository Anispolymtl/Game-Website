import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InventoryFullPopupComponent } from '@app/components/inventory-full-popup/inventory-full-popup/inventory-full-popup.component';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ItemType } from '@common/constants';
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

        playerServiceSpy = jasmine.createSpyObj('PlayerService', [], {
            currentPlayer$: mockCurrentPlayer$
        });

        await TestBed.configureTestingModule({
            imports: [
                PlayerInventoryComponent,
                InventoryTileComponent,
                InventoryFullPopupComponent
            ],
            providers: [
                { provide: SocketClientService, useValue: socketServiceSpy },
                { provide: PlayerService, useValue: playerServiceSpy }
            ]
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
            // Setup
            const rejectedItem = ItemType.ATTR1;
            component.inventoryFull = true;
            component.itemPickedUp = ItemType.ATTR2;
            component.itemCoords = { x: 1, y: 2 };

            // Action
            component.onItemRejection(rejectedItem);

            // Assert
            expect(component.inventoryFull).toBeFalse();
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(
                SocketEvent.itemRejected,
                {
                    type: ItemType.ATTR2,
                    coords: { x: 1, y: 2 },
                    rejected: rejectedItem
                }
            );
        });
    });

    describe('inventory full handling', () => {
        it('should handle inventory full event correctly', () => {
            // Setup
            const mockResponse = {
                type: ItemType.ATTR1,
                coords: { x: 3, y: 4 }
            };

            // Simulate the socket event
            const onCall = socketServiceSpy.on.calls.argsFor(0);
            const inventoryFullCallback = onCall[1];

            // Action
            inventoryFullCallback(mockResponse);

            // Assert
            expect(component.itemPickedUp).toBe(ItemType.ATTR1);
            expect(component.itemCoords).toEqual({ x: 3, y: 4 });
            expect(component.inventoryFull).toBeTrue();
        });
    });

    describe('lifecycle hooks', () => {
        it('should subscribe to inventoryFull event on init', () => {
            expect(socketServiceSpy.on).toHaveBeenCalledWith(
                SocketEvent.inventoryFull,
                jasmine.any(Function)
            );
        });

        it('should unsubscribe from inventoryFull event on destroy', () => {
            component.ngOnDestroy();
            expect(socketServiceSpy.off).toHaveBeenCalledWith(
                SocketEvent.inventoryFull,
                jasmine.any(Function)
            );
        });
    });
});
