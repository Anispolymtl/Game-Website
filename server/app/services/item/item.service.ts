import { RoomInfo } from '@app-server/classes/room-info/roomInfo';
import { ItemType } from '@common/constants';
import { Coords } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ItemService { 

    handleItemPickup(roomInfo: RoomInfo, playerId: string, coords: Coords): void {
        const tile = roomInfo.getBoardTile(coords);
        const player = roomInfo.getPlayer(playerId);

        console.log('[handleItemPickup] Attempting to pick up item:', tile, player.name);

        if (tile.item !== ItemType.NONE && tile.item !== ItemType.START) {
            if (player.inventory.length < 2) {
                player.inventory.push(tile.item);
                const pickedItem = tile.item;
                console.log('[handleItemPickup] Item picked up:', pickedItem, 'by player:', player.name);
                tile.item = ItemType.NONE;
                console.log('[handleItemPickup] Item removed from tile:', tile.item, 'at coords:', coords);

                // Informer tous les joueurs de la disparition de l'item sur la tuile
                roomInfo.emitToRoom(SocketEvent.itemRemoved, coords);

                // Informer uniquement le joueur qui a ramassé l'item
                roomInfo.emitToPlayer(SocketEvent.itemPickedUp, {
                    item: pickedItem,
                    coords,
                    playerId
                }, playerId);
                // ajouter le emit du journal de la salle
            } else {
                roomInfo.emitToPlayer(SocketEvent.inventoryFull, {
                    item: tile.item,
                    coords
                }, playerId);
            }
        }
    }

}
