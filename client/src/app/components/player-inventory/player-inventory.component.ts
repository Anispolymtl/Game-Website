import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ItemType } from '@common/constants';
import { Coords, ItemPickedUpResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { InventoryFullPopupComponent } from '@app/components/inventory-full-popup/inventory-full-popup/inventory-full-popup.component';

@Component({
    selector: 'app-player-inventory',
    standalone: true,
    imports: [CommonModule, InventoryTileComponent, InventoryFullPopupComponent],
    templateUrl: './player-inventory.component.html',
    styleUrl: './player-inventory.component.scss',
})
export class PlayerInventoryComponent implements OnInit, OnDestroy {
    inventorySlot1: ItemType;
    inventorySlot2: ItemType;
    inventoryFull: boolean;
    itemPickedUp: ItemType;
    itemCoords: Coords;

    constructor(
        private socketService: SocketClientService,
        private playerService: PlayerService,
    ) {
        this.inventoryFull = false;
        this.itemPickedUp = ItemType.NONE;
        this.itemCoords = { x: 0, y: 0 };
        this.playerService.currentPlayer$.subscribe((player: Player) => {
            this.inventorySlot1 = player.inventory[0] || ItemType.NONE;
            this.inventorySlot2 = player.inventory[1] || ItemType.NONE;
        });
    }

    ngOnInit() {
        this.socketService.on(SocketEvent.inventoryFull, this.inventoryFullListener);
    }

    ngOnDestroy() {
        this.socketService.off(SocketEvent.inventoryFull, this.inventoryFullListener);
    }

    onItemRejection(item: ItemType): void {
        this.inventoryFull = false;
        const rejectedItem: ItemPickedUpResponse = { type: this.itemPickedUp, coords: this.itemCoords, rejected: item };
        this.socketService.emit(SocketEvent.itemRejected, rejectedItem);
    }

    private inventoryFullListener = (item: ItemPickedUpResponse) => {
        this.itemPickedUp = item.type;
        this.itemCoords = item.coords;
        this.inventoryFull = true;
    };
}
