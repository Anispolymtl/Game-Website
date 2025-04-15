import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { InventoryFullPopupComponent } from '@app/components/inventory-full-popup/inventory-full-popup/inventory-full-popup.component';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ItemType } from '@common/enums';
import { Coords, ItemPickedUpResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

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

    private socketService: SocketClientService;
    private playerService: PlayerService;

    constructor() {
        this.socketService = inject(SocketClientService);
        this.playerService = inject(PlayerService);

        this.inventoryFull = false;
        this.itemPickedUp = ItemType.NONE;
        this.itemCoords = { x: 0, y: 0 };

        this.resetInventory();

        this.playerService.currentPlayer$.subscribe((player: Player) => {
            this.inventorySlot1 = player.inventory[0] || ItemType.NONE;
            this.inventorySlot2 = player.inventory[1] || ItemType.NONE;
        });
    }

    ngOnInit(): void {
        this.socketService.on(SocketEvent.InventoryFull, this.inventoryFullListener);
        this.socketService.on(SocketEvent.EndTurn, this.turnEndingListener);
        this.socketService.on(SocketEvent.EndGame, this.turnEndingListener);
    }

    ngOnDestroy(): void {
        this.socketService.off(SocketEvent.InventoryFull, this.inventoryFullListener);
        this.socketService.off(SocketEvent.EndTurn, this.turnEndingListener);
        this.socketService.off(SocketEvent.EndGame, this.turnEndingListener);
    }

    onItemRejection(item: ItemType): void {
        this.inventoryFull = false;
        const rejectedItem: ItemPickedUpResponse = { type: this.itemPickedUp, coords: this.itemCoords, rejected: item };
        this.socketService.emit(SocketEvent.ItemRejected, rejectedItem);
    }

    private inventoryFullListener = (item: ItemPickedUpResponse) => {
        this.itemPickedUp = item.type;
        this.itemCoords = item.coords;
        this.inventoryFull = true;
    };

    private turnEndingListener = () => {
        if (this.itemPickedUp && this.inventoryFull) {
            this.inventoryFull = false;
            this.socketService.emit(SocketEvent.ItemRejected, this.itemPickedUp);
            this.itemCoords = { x: 0, y: 0 };
            this.itemPickedUp = ItemType.NONE;
        }
    };

    private resetInventory(): void {
        const currentPlayer = this.playerService.getPlayer;
        const updatedPlayer = {
            ...currentPlayer,
            inventory: [ItemType.NONE, ItemType.NONE],
        };
        this.playerService.setCurrentPlayer(updatedPlayer);
    }
}
