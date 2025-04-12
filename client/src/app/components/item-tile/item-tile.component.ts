import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, Input, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import { ImageService } from '@app/services/image/image.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { ITEM_TILE_HEIGHT, ITEM_TILE_WIDTH, ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE } from '@common/constants';
import { ItemType } from "@common/enums";
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-item-tile',
    imports: [CommonModule],
    templateUrl: './item-tile.component.html',
    styleUrl: './item-tile.component.scss',
})
export class ItemTileComponent implements OnInit, OnDestroy {
    @ViewChild('itemImage', { static: true }) itemImage!: ElementRef<HTMLImageElement>;
    @Input() type: ItemType;
    @Input() itemId: number;

    capSubscription: Subscription;
    countSubscription: Subscription;
    isInactive: boolean;

    tileHeight: string;
    tileWidth: string;

    isBeingDragged: boolean;
    hoveredItemId: number | null = null;
    itemDescription: string;
    itemTitle: string;

    image: string;
    count = signal(0);

    private readonly imageService: ImageService;
    private readonly paintingService: PaintingToolService;
    private readonly itemStateService: ItemStateService;

    constructor() {
        this.imageService = inject(ImageService);
        this.paintingService = inject(PaintingToolService);
        this.itemStateService = inject(ItemStateService);
        this.isInactive = false;
        this.isBeingDragged = false;
        this.tileHeight = ITEM_TILE_HEIGHT;
        this.tileWidth = ITEM_TILE_WIDTH;
    }

    ngOnInit(): void {
        this.image = this.imageService.getItemImage(this.type);
        this.setCapSubscription();
        this.setCountSubscription();
    }

    ngOnDestroy(): void {
        if (this.capSubscription) this.capSubscription.unsubscribe();
        if (this.countSubscription) this.countSubscription.unsubscribe();
    }

    onDragStart(event: DragEvent): void {
        if (this.isInactive) {
            event.preventDefault();
            return;
        }

        const mouseOffset = 20;
        if (event.dataTransfer) {
            event.dataTransfer.setDragImage(this.itemImage.nativeElement, mouseOffset, mouseOffset);
            this.paintingService.selectedItem = this.type;
        }
        this.isBeingDragged = true;
    }

    onDragEnd(): void {
        this.paintingService.selectedItem = ItemType.NONE;
        this.isBeingDragged = false;
    }

    onDragOver(event: DragEvent): void {
        event.preventDefault();
    }

    onDrop(event: DragEvent): void {
        event.preventDefault();
        this.paintingService.returnItem(this.type);
        this.isBeingDragged = false;
    }

    onHover(item: number): void {
        this.hoveredItemId = item;
        this.itemDescription = ITEM_TYPE_DESCRIPTIONS[this.type];
        this.itemTitle = ITEM_TYPE_TITLE[this.type];
    }

    onLeave(): void {
        this.hoveredItemId = null;
        this.itemDescription = '';
        this.itemTitle = '';
    }

    private setCapSubscription(): void {
        this.itemStateService.getItemObservable(this.type).subscribe((isCapped) => (this.isInactive = isCapped));
    }

    private setCountSubscription(): void {
        const countObservable = this.itemStateService.getItemCountObservable(this.type);

        if (countObservable) {
            this.capSubscription = countObservable.subscribe((newCount) => {
                this.count.set(newCount);
            });
        }
    }
}
