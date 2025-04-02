import { Injectable } from '@angular/core';
import { PlayerService } from '@app/services/player/player.service';
import { ItemType } from '@common/constants';
// import { SocketClientService } from '../socket-client/socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class PlayerInventoryService {
    constructor(
        // private socketService: SocketClientService,
        private playerService: PlayerService,
    ) {}

    addItem(item: ItemType): boolean {
        const currentPlayer = this.playerService.getPlayer;
        const emptySlot = currentPlayer.inventory.findIndex((slot) => slot === ItemType.NONE);

        if (emptySlot !== -1) {
            const newInventory = [...currentPlayer.inventory];
            newInventory[emptySlot] = item;

            // Mettre à jour le player via PlayerService
            // ++ ajouter les stats au player pour item de type 1.
            const updatedPlayer = {
                ...currentPlayer,
                inventory: newInventory,
            };
            this.playerService.setCurrentPlayer(updatedPlayer);
            return true;
        }
        return false;
    }

    removeItem(slot: number): void {
        const currentPlayer = this.playerService.getPlayer;
        if (slot >= 0 && slot < currentPlayer.inventory.length) {
            const newInventory = [...currentPlayer.inventory];
            newInventory[slot] = ItemType.NONE;

            // Mettre à jour le player via PlayerService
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
