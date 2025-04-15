import { inject, Injectable } from '@angular/core';
import { GenericObjectGeneratorService } from '@app/services/generic-object-generator/generic-object-generator.service';
import { GAMEPLAY_ITEMS } from '@common/constants';
import { GameMode, ItemType } from '@common/enums';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ItemStateService {
    private _randomItemCount$: BehaviorSubject<number>;
    private _startItemCount$: BehaviorSubject<number>;

    private _itemCount: Record<ItemType, number>;
    private _totalItemCount: number;

    private _itemsRequired: Record<ItemType, number>;
    private _itemAtCapSubj: Record<ItemType, BehaviorSubject<boolean>>;

    private _maxPlayers: number;
    private _maxItems: number;
    private _gameMode: GameMode;

    private readonly genericObjectGenerator: GenericObjectGeneratorService;

    constructor() {
        this.genericObjectGenerator = inject(GenericObjectGeneratorService);

        this._itemsRequired = this.genericObjectGenerator.getInitializedItemRecord(() => 1);
        this._itemAtCapSubj = this.genericObjectGenerator.getInitializedItemRecord(() => new BehaviorSubject(false));

        this._randomItemCount$ = new BehaviorSubject(0);
        this._startItemCount$ = new BehaviorSubject(0);
    }

    initialize(maxPlayers: number, maxItems: number, gameMode: GameMode): void {
        this._maxPlayers = maxPlayers;
        this._maxItems = maxItems;
        this._gameMode = gameMode;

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
        return this._itemAtCapSubj[item];
    }

    getItemCountObservable(type: ItemType): Observable<number> | null {
        let observable: Observable<number> | null = null;

        if (type === ItemType.RANDOM) observable = this._randomItemCount$.asObservable();
        else if (type === ItemType.START) observable = this._startItemCount$.asObservable();

        return observable;
    }

    isItemAtCap(item: ItemType): boolean {
        return this._itemAtCapSubj[item].value;
    }

    updateItemsState(itemAtCoords: ItemType, item: ItemType): void {
        if (itemAtCoords !== ItemType.NONE) this.reduceItemCount(itemAtCoords);
        if (item !== ItemType.NONE) this.increaseItemCount(item);
        this.updateStackableItemsView();
    }

    private reloadItemsInfo(): void {
        this._itemCount = this.genericObjectGenerator.getInitializedItemRecord(() => 0);
        this._totalItemCount = 0;
        this.resetItemCap();
    }

    private resetItemCap(): void {
        Object.values(this._itemAtCapSubj).forEach((val) => val.next(false));
    }

    private setItemCountRequirements(): void {
        this._itemsRequired[ItemType.RANDOM] = this._maxItems;
        this._itemsRequired[ItemType.START] = this._maxPlayers;
        this._itemsRequired[ItemType.FLAG] = this._gameMode === GameMode.CTF ? 1 : 0;
    }

    private updateStackableItemsView(): void {
        const startItemsLeft = this._maxPlayers - this._itemCount[ItemType.START];
        if (this._startItemCount$.value !== startItemsLeft) this._startItemCount$.next(startItemsLeft);

        const randomItemsLeft = this._maxItems - this._totalItemCount;
        if (this._randomItemCount$.value !== randomItemsLeft) this._randomItemCount$.next(randomItemsLeft);
    }

    private increaseItemCount(item: ItemType): void {
        this._itemCount[item]++;

        if (GAMEPLAY_ITEMS.includes(item) && ++this._totalItemCount === this._maxItems) {
            this.updateGameplayItemsState();
        } else if (this._itemCount[item] === this._itemsRequired[item]) this._itemAtCapSubj[item].next(true);
    }

    private reduceItemCount(item: ItemType): void {
        this._itemCount[item]--;

        if (GAMEPLAY_ITEMS.includes(item) && this._totalItemCount-- === this._maxItems) this.updateGameplayItemsState();
        else this._itemAtCapSubj[item].next(false);
    }

    private updateGameplayItemsState(): void {
        for (const item of GAMEPLAY_ITEMS) {
            this._itemAtCapSubj[item].next(this._totalItemCount === this._maxItems || this._itemCount[item] === this._itemsRequired[item]);
        }
    }
}
