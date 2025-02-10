import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, Input, OnInit, signal, ViewChild, OnDestroy } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';
import { ImageService } from '@app/services/image-service/image.service';
import { ItemStateService } from '@app/services/item-state/item-state.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { ITEM_TILE_HEIGHT, ITEM_TILE_WIDTH, ItemType } from '@common/constants';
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

    capSubscription: Subscription;
    countSubscription: Subscription;
    isInactive = false;

    tileHeight = ITEM_TILE_HEIGHT;
    tileWidth = ITEM_TILE_WIDTH;

    imageService = inject(ImageService);
    paintingService = inject(PaintingToolService);
    itemStateService = inject(ItemStateService);

    image: string;
    count = signal(0);

    ngOnInit() {
        this.image = this.imageService.getItemImage(this.type);
        this.setCapSubscription();
        this.setCountSubscription();
    }

    ngOnDestroy() {
        if (this.capSubscription) this.capSubscription.unsubscribe();
        if (this.countSubscription) this.countSubscription.unsubscribe();
    }

    onDragStart(event: DragEvent) {
        if (this.isInactive) {
            event.preventDefault();
            return;
        }

        const mouseOffset = 20;
        if (event.dataTransfer) {
            event.dataTransfer.setDragImage(this.itemImage.nativeElement, mouseOffset, mouseOffset);
            this.paintingService.selectedItem = this.type;
        }
    }

    onDragEnd() {
        this.paintingService.selectedItem = ItemType.NONE;
    }

    onDragOver(event: DragEvent) {
        event.preventDefault();
    }

    onDrop(event: DragEvent) {
        event.preventDefault();
        this.paintingService.returnItem(this.type);
    }

    setCapSubscription() {
        this.itemStateService.getItemObservable(this.type).subscribe(isCapped => this.isInactive = isCapped);
    }

    setCountSubscription() {
        const countObservable = this.itemStateService.getItemCountObservable(this.type);

        if (countObservable) {
            this.capSubscription = countObservable.subscribe((newCount) => {
                this.count.set(newCount);
            });
        }
    }
}
