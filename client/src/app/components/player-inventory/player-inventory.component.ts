import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ItemType } from '@common/constants';
import { SocketEvent } from '@common/socket-events';
import { Subject } from 'rxjs';
import { distinctUntilChanged, takeUntil } from 'rxjs/operators';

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

    constructor(
        private socketService: SocketClientService,
        private inventoryService: PlayerInventoryService
    ) {}

    ngOnInit() {
        // Subscribe to inventory changes
        this.inventoryService.currentInventory
            .pipe(
                takeUntil(this.destroy$),
                distinctUntilChanged((prev, curr) =>
                    prev[0] === curr[0] && prev[1] === curr[1]
                )
            )
            .subscribe(inventory => {
                this.itemType1 = inventory[0];
                this.itemType2 = inventory[1];
            });
    }

    useItem(slot: number): void {
        const item = slot === 0 ? this.itemType1 : this.itemType2;
        if (item !== ItemType.NONE) {
            this.socketService.emit(SocketEvent.useItem, { slot, item });
            this.inventoryService.removeItem(slot);
        }
    }

    ngOnDestroy() {
        this.destroy$.next();
        this.destroy$.complete();
    }
}
