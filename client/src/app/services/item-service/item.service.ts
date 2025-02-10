import { inject, Injectable } from '@angular/core';
import { GameMode, GAMEPLAY_ITEMS, ItemType, TERRAIN_TILES } from '@common/constants';
import { Coords } from '@common/interfaces';
import { BehaviorSubject, Observable } from 'rxjs';
import { BoardService } from '../board-service/board.service';
import { HelperService } from '../helper-service/helper.service';

@Injectable({
    providedIn: 'root'
})
export class ItemService {
    private readonly helper = inject(HelperService);
    private readonly boardService = inject(BoardService);

    private randomItemCount$: BehaviorSubject<number>;
    private startItemCount$: BehaviorSubject<number>;

    private itemCount: Record<ItemType, number>;
    private totalItemCount: number;

    private itemsRequired: Record<ItemType, number>;
    private isItemAtCap: Record<ItemType, BehaviorSubject<boolean>>;

    constructor() {
        this.randomItemCount$ = new BehaviorSubject(0);
        this.startItemCount$ = new BehaviorSubject(0);
    }

    initialize() {
        this.setItemCountRequirements();
        this.reloadItemsInfo();
    }

    getItemObservable(item: ItemType): Observable<boolean> {
        return this.isItemAtCap[item];
    }

    getItemCountObservable(type: ItemType): Observable<number> | null {
        let observable: Observable<number> | null = null;

        if (type === ItemType.RAND) observable = this.randomItemCount$.asObservable();
        else if (type === ItemType.START) observable = this.startItemCount$.asObservable();

        return observable;
    }

    updateTileItem(coords: Coords, item: ItemType) {
        if (!this.isItemAtCap[item].value && TERRAIN_TILES.includes(this.boardService.getTileType(coords))) {
            this.updateItemsState(coords, item);
            this.boardService.updateTileItem(coords, item);
        }
    }

    moveItem(initCoords: Coords, finalCoords: Coords) {
        const item = this.boardService.getTileItem(initCoords);
        if (this.helper.isItemMoveValid(finalCoords)) {
            this.updateTileItem(initCoords, ItemType.NONE);
            this.updateTileItem(finalCoords, item);
        }
    }

    loadItems(itemCoords: [Coords, ItemType][]) {
        for (const [coord, item] of itemCoords) this.updateTileItem(coord, item);
    }

    reloadItemsInfo() {
        this.itemCount = this.helper.getInitializedItemRecord(() => 0);
        this.totalItemCount = 0;
        this.updateStackableItemsView();
        this.resetItemCap();
    }

    private resetItemCap() {
        Object.values(this.isItemAtCap).forEach((val) => val.next(false));
    }

    private setItemCountRequirements() {
        this.itemsRequired[ItemType.RAND] = this.boardService.sizeConfig.maxItems;
        this.itemsRequired[ItemType.START] = this.boardService.sizeConfig.maxPlayers;
        this.itemsRequired[ItemType.FLAG] = this.boardService.gameInfo.gameMode === GameMode.CTF ? 1 : 0;
    }

    private updateStackableItemsView() {
        const startItemsLeft = this.boardService.sizeConfig.maxPlayers - this.itemCount[ItemType.START];
        if (this.startItemCount$.value !== startItemsLeft) this.startItemCount$.next(startItemsLeft);

        const randomItemsLeft = this.boardService.sizeConfig.maxItems - this.totalItemCount;
        if (this.randomItemCount$.value !== randomItemsLeft) this.randomItemCount$.next(randomItemsLeft);
    }

    private updateItemsState(coords: Coords, item: ItemType) {
        const itemAtCoords = this.boardService.getTileItem(coords);

        if (itemAtCoords !== ItemType.NONE) this.reduceItemCount(itemAtCoords);

        if (item !== ItemType.NONE) this.increaseItemCount(item);

        this.updateStackableItemsView();
    }

    private reduceItemCount(item: ItemType) {
        this.itemCount[item]--;

        if (this.helper.isGameplayItem(item) && this.totalItemCount-- === this.boardService.sizeConfig.maxItems) this.updateGameplayItemsState();
        else this.isItemAtCap[item].next(false);
    }

    private increaseItemCount(item: ItemType) {
        this.itemCount[item]++;

        if (this.helper.isGameplayItem(item) && ++this.totalItemCount === this.boardService.sizeConfig.maxItems) {
            this.updateGameplayItemsState();
        } else if (this.itemCount[item] === this.itemsRequired[item]) this.isItemAtCap[item].next(true);
    }

    private updateGameplayItemsState() {
        for (const item of GAMEPLAY_ITEMS) {
            this.isItemAtCap[item].next(this.totalItemCount === this.boardService.sizeConfig.maxItems || this.itemCount[item] === this.itemsRequired[item]);
        }
    }
}
