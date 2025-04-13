import { inject, Injectable } from '@angular/core';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generator/generic-object-generator.service';
import { GAMEPLAY_ITEMS } from '@common/constants';
import { GameMode, ItemType } from '@common/enums';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ItemStateService {
    private randomItemCount$: BehaviorSubject<number>;
    private startItemCount$: BehaviorSubject<number>;

    private itemCount: Record<ItemType, number>;
    private totalItemCount: number;

    private itemsRequired: Record<ItemType, number>;
    private itemAtCapSubj: Record<ItemType, BehaviorSubject<boolean>>;

    private maxPlayers: number;
    private maxItems: number;
    private gameMode: GameMode;

    private readonly genericObjectGenerator: GenericObjectGeneratorService;

    constructor() {
        this.genericObjectGenerator = inject(GenericObjectGeneratorService);

        this.itemsRequired = this.genericObjectGenerator.getInitializedItemRecord(() => 1);
        this.itemAtCapSubj = this.genericObjectGenerator.getInitializedItemRecord(() => new BehaviorSubject(false));

        this.randomItemCount$ = new BehaviorSubject(0);
        this.startItemCount$ = new BehaviorSubject(0);
    }

    initialize(maxPlayers: number, maxItems: number, gameMode: GameMode): void {
        this.maxPlayers = maxPlayers;
        this.maxItems = maxItems;
        this.gameMode = gameMode;

        this.setItemCountRequirements();
        this.reloadItemsInfo();
        this.updateStackableItemsView();
    }

    loadItems(items: ItemType[] = []): void {
        this.reloadItemsInfo();
        for (const item of items) this.increaseItemCount(item);
        this.updateStackableItemsView();
    }

    getItemObservable(item: ItemType): Observable<boolean> {
        return this.itemAtCapSubj[item];
    }

    getItemCountObservable(type: ItemType): Observable<number> | null {
        let observable: Observable<number> | null = null;

        if (type === ItemType.RANDOM) observable = this.randomItemCount$.asObservable();
        else if (type === ItemType.START) observable = this.startItemCount$.asObservable();

        return observable;
    }

    isItemAtCap(item: ItemType): boolean {
        return this.itemAtCapSubj[item].value;
    }

    updateItemsState(itemAtCoords: ItemType, item: ItemType): void {
        if (itemAtCoords !== ItemType.NONE) this.reduceItemCount(itemAtCoords);
        if (item !== ItemType.NONE) this.increaseItemCount(item);
        this.updateStackableItemsView();
    }

    private reloadItemsInfo(): void {
        this.itemCount = this.genericObjectGenerator.getInitializedItemRecord(() => 0);
        this.totalItemCount = 0;
        this.resetItemCap();
    }

    private resetItemCap(): void {
        Object.values(this.itemAtCapSubj).forEach((val) => val.next(false));
    }

    private setItemCountRequirements(): void {
        this.itemsRequired[ItemType.RANDOM] = this.maxItems;
        this.itemsRequired[ItemType.START] = this.maxPlayers;
        this.itemsRequired[ItemType.FLAG] = this.gameMode === GameMode.CTF ? 1 : 0;
    }

    private updateStackableItemsView(): void {
        const startItemsLeft = this.maxPlayers - this.itemCount[ItemType.START];
        if (this.startItemCount$.value !== startItemsLeft) this.startItemCount$.next(startItemsLeft);

        const randomItemsLeft = this.maxItems - this.totalItemCount;
        if (this.randomItemCount$.value !== randomItemsLeft) this.randomItemCount$.next(randomItemsLeft);
    }

    private increaseItemCount(item: ItemType): void {
        this.itemCount[item]++;

        if (GAMEPLAY_ITEMS.includes(item) && ++this.totalItemCount === this.maxItems) {
            this.updateGameplayItemsState();
        } else if (this.itemCount[item] === this.itemsRequired[item]) this.itemAtCapSubj[item].next(true);
    }

    private reduceItemCount(item: ItemType): void {
        this.itemCount[item]--;

        if (GAMEPLAY_ITEMS.includes(item) && this.totalItemCount-- === this.maxItems) this.updateGameplayItemsState();
        else this.itemAtCapSubj[item].next(false);
    }

    private updateGameplayItemsState(): void {
        for (const item of GAMEPLAY_ITEMS) {
            this.itemAtCapSubj[item].next(this.totalItemCount === this.maxItems || this.itemCount[item] === this.itemsRequired[item]);
        }
    }
}
