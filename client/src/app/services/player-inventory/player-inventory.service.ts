import { Injectable } from '@angular/core';
import { ItemType } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';
import { SocketClientService } from '../socket-client/socket-client.service';

@Injectable({
    providedIn: 'root',
})
export class PlayerInventoryService {
    private inventories: Map<string, BehaviorSubject<ItemType[]>> = new Map();

    constructor(private socketService: SocketClientService) {}

    private getPlayerInventory(playerId: string): BehaviorSubject<ItemType[]> {
        if (!this.inventories.has(playerId)) {
            this.inventories.set(playerId, new BehaviorSubject<ItemType[]>([ItemType.NONE, ItemType.NONE]));
        }
        return this.inventories.get(playerId)!;
    }

    get currentInventory(): Observable<ItemType[]> {
        const playerId = this.socketService.getClientId;
        return this.getPlayerInventory(playerId).asObservable();
    }

    addItem(item: ItemType): boolean {
        const playerId = this.socketService.getClientId;
        const inventory = this.getPlayerInventory(playerId);
        const currentInv = inventory.value;
        const emptySlot = currentInv.findIndex(slot => slot === ItemType.NONE);

        if (emptySlot === -1) return false;

        const newInv = [...currentInv];
        newInv[emptySlot] = item;
        inventory.next(newInv);
        return true;
    }

    removeItem(slot: number): void {
        const playerId = this.socketService.getClientId;
        const inventory = this.getPlayerInventory(playerId);
        const currentInv = [...inventory.value];
        currentInv[slot] = ItemType.NONE;
        inventory.next(currentInv);
    }

    resetInventory(): void {
        const playerId = this.socketService.getClientId;
        this.getPlayerInventory(playerId).next([ItemType.NONE, ItemType.NONE]);
    }

    // Utile pour réinitialiser tous les inventaires au début d'une nouvelle partie
    clearAllInventories(): void {
        this.inventories.clear();
    }
}