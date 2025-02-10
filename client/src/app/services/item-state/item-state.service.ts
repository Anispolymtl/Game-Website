import { inject, Injectable } from '@angular/core';
import { GameMode, GAMEPLAY_ITEMS, ItemType } from '@common/constants';
import { BehaviorSubject, Observable } from 'rxjs';
import { GenericTypeGeneratorService } from '../generic-type-generatior/generic-type-generator.service';

@Injectable({
    providedIn: 'root'
})
export class ItemStateService {
    private readonly genericTypeGenerator = inject(GenericTypeGeneratorService);

    private randomItemCount$: BehaviorSubject<number>;
    private startItemCount$: BehaviorSubject<number>;

    private itemCount: Record<ItemType, number>;
    private totalItemCount: number;

    private itemsRequired: Record<ItemType, number>;
    private itemAtCapSubj: Record<ItemType, BehaviorSubject<boolean>>;

    private maxPlayers: number;
    private maxItems: number;
    private gameMode: GameMode;

    constructor() {
        this.itemsRequired = this.genericTypeGenerator.getInitializedItemRecord(() => 1);
        this.itemAtCapSubj = this.genericTypeGenerator.getInitializedItemRecord(() => new BehaviorSubject(false));

        this.randomItemCount$ = new BehaviorSubject(0);
        this.startItemCount$ = new BehaviorSubject(0);
    }

    initialize(maxPlayers: number, maxItems: number, gameMode: GameMode) {
        this.maxPlayers = maxPlayers;
        this.maxItems = maxItems;
        this.gameMode = gameMode;


        this.reset();
    }

    reset() {
        this.setItemCountRequirements();
        this.reloadItemsInfo();
    }

    loadItems(items: ItemType[]) {
        for (const item of items) this.increaseItemCount(item);
        this.updateStackableItemsView();
    }

    getItemObservable(item: ItemType): Observable<boolean> {
        return this.itemAtCapSubj[item];
    }

    getItemCountObservable(type: ItemType): Observable<number> | null {
        let observable: Observable<number> | null = null;

        if (type === ItemType.RAND) observable = this.randomItemCount$.asObservable();
        else if (type === ItemType.START) observable = this.startItemCount$.asObservable();

        return observable;
    }

    isItemAtCap(item: ItemType): boolean {
        return this.itemAtCapSubj[item].value;
    }

    reloadItemsInfo() {
        this.itemCount = this.genericTypeGenerator.getInitializedItemRecord(() => 0);
        this.totalItemCount = 0;
        this.updateStackableItemsView();
        this.resetItemCap();
    }

    updateItemsState(itemAtCoords: ItemType, item: ItemType) {
        if (itemAtCoords !== ItemType.NONE) this.reduceItemCount(itemAtCoords);
        if (item !== ItemType.NONE) this.increaseItemCount(item);
        this.updateStackableItemsView();
    }

    private resetItemCap() {
        Object.values(this.isItemAtCap).forEach((val) => val.next(false));
    }

    private setItemCountRequirements() {
        this.itemsRequired[ItemType.RAND] = this.maxItems;
        this.itemsRequired[ItemType.START] = this.maxPlayers;
        this.itemsRequired[ItemType.FLAG] = this.gameMode === GameMode.CTF ? 1 : 0;
    }

    private updateStackableItemsView() {
        const startItemsLeft = this.maxPlayers - this.itemCount[ItemType.START];
        if (this.startItemCount$.value !== startItemsLeft) this.startItemCount$.next(startItemsLeft);

        const randomItemsLeft = this.maxItems - this.totalItemCount;
        if (this.randomItemCount$.value !== randomItemsLeft) this.randomItemCount$.next(randomItemsLeft);
    }

    private increaseItemCount(item: ItemType) {
        this.itemCount[item]++;

        if (GAMEPLAY_ITEMS.includes(item) && ++this.totalItemCount === this.maxItems) {
            this.updateGameplayItemsState();
        } else if (this.itemCount[item] === this.itemsRequired[item]) this.itemAtCapSubj[item].next(true);
    }

    private reduceItemCount(item: ItemType) {
        this.itemCount[item]--;

        if (GAMEPLAY_ITEMS.includes(item) && this.totalItemCount-- === this.maxItems) this.updateGameplayItemsState();
        else this.itemAtCapSubj[item].next(false);
    }

    private updateGameplayItemsState() {
        for (const item of GAMEPLAY_ITEMS) {
            this.itemAtCapSubj[item].next(this.totalItemCount === this.maxItems || this.itemCount[item] === this.itemsRequired[item]);
        }
    }
}
