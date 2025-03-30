import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ItemType } from '@common/constants';
import { Coords } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Subject } from 'rxjs';

@Component({
    selector: 'app-player-inventory',
    standalone: true,
    imports: [CommonModule, InventoryTileComponent],
    templateUrl: './player-inventory.component.html',
    styleUrl: './player-inventory.component.scss',
})
export class PlayerInventoryComponent implements OnInit, OnDestroy {
    itemType1: ItemType = ItemType.NONE;
    itemType2: ItemType = ItemType.NONE;

    private destroy$ = new Subject<void>();

    constructor(private socketService: SocketClientService) {}

    ngOnInit() {
        this.socketService.on<{ item: ItemType, coords: Coords }>(
            SocketEvent.itemPickedUp,
            (response) => {
                this.addItemToInventory(response.item);
            }
        );
    }

    ngOnDestroy() {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private addItemToInventory(item: ItemType): void {
        if (this.itemType1 === ItemType.NONE) {
            this.itemType1 = item;
        } else if (this.itemType2 === ItemType.NONE) {
            this.itemType2 = item;
        }
    }
}
