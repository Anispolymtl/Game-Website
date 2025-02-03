import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, Input, OnInit, signal, ViewChild } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';
import { ImageService } from '@app/services/image-service/image.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { ItemType } from '@common/constants';
import { Subscription } from 'rxjs';
import { ITEM_TILE_HEIGHT, ITEM_TILE_WIDTH } from 'src/constants';

@Component({
    selector: 'app-item-tile',
    imports: [CommonModule],
    templateUrl: './item-tile.component.html',
    styleUrl: './item-tile.component.scss',
})
export class ItemTileComponent implements OnInit {
    @ViewChild('itemImage', { static: true }) itemImage!: ElementRef<HTMLImageElement>;
    @Input() type: ItemType;

    capSubscription: Subscription;
    countSubscription: Subscription;
    isInactive = false;

    tileHeight = ITEM_TILE_HEIGHT;
    tileWidth = ITEM_TILE_WIDTH;

    imageService = inject(ImageService);
    paintingService = inject(PaintingToolService);
    boardService = inject(BoardService);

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
        const capObservable = this.boardService.getItemObservable(this.type);
        this.capSubscription = capObservable.subscribe(state => (this.isInactive = state));
    }

    setCountSubscription() {
        const countObservable = this.boardService.getItemCountObservable(this.type);

        if (countObservable) {
            this.capSubscription = countObservable.subscribe((newCount) => {
                this.count.set(newCount);
            });
        }
    }
}
