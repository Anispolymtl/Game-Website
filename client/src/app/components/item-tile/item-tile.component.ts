import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, Input, OnInit, signal, ViewChild } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';
import { ItemService } from '@app/services/item-service/item.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { ITEM_TILE_HEIGHT, ITEM_TILE_WIDTH, ItemType } from '@common/constants';
import { Observable } from 'rxjs';

@Component({
    selector: 'app-item-tile',
    imports: [CommonModule],
    templateUrl: './item-tile.component.html',
    styleUrl: './item-tile.component.scss',
})
export class ItemTileComponent implements OnInit {
    @ViewChild('itemImage', { static: true }) itemImage!: ElementRef<HTMLImageElement>;
    @Input() type: ItemType;

    capObservable: Observable<boolean>;
    countObservable: Observable<number> | null;
    isInactive = false;

    tileHeight = ITEM_TILE_HEIGHT;
    tileWidth = ITEM_TILE_WIDTH;

    imageService = inject(ImageService);
    paintingService = inject(PaintingToolService);
    itemService = inject(ItemService);

    image: string;
    count = signal(0);

    ngOnInit() {
        this.image = this.imageService.getItemImage(this.type);
        this.capObservable = this.itemService.getItemObservable(this.type);

        this.capObservable.subscribe((state) => (this.isInactive = state));
        this.setCountObserver();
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

    setCountObserver() {
        this.countObservable = this.itemService.getItemCountObservable(this.type);

        if (this.countObservable) {
            this.countObservable.subscribe((newCount) => {
                this.count.set(newCount);
            });
        }
    }
}
