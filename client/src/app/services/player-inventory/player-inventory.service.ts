import { Injectable } from '@angular/core';
import { PlayerService } from '@app/services/player/player.service';
import { ItemType } from '@common/enums';

@Injectable({
    providedIn: 'root',
})
export class PlayerInventoryService {

    constructor(private playerService: PlayerService) {}

    removeItem(slot: number): void {
        const currentPlayer = this.playerService.getPlayer;
        if (slot >= 0 && slot < currentPlayer.inventory.length) {
            const newInventory = [...currentPlayer.inventory];
            newInventory[slot] = ItemType.NONE;

            const updatedPlayer = {
                ...currentPlayer,
                inventory: newInventory,
            };
            this.playerService.setCurrentPlayer(updatedPlayer);
        }
    }

    resetInventory(): void {
        const currentPlayer = this.playerService.getPlayer;
        const updatedPlayer = {
            ...currentPlayer,
            inventory: [ItemType.NONE, ItemType.NONE],
        };
        this.playerService.setCurrentPlayer(updatedPlayer);
    }
}
