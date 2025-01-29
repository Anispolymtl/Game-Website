import { Component, inject, Input, OnInit } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';
import { ItemType } from '@common/constants';

@Component({
    selector: 'app-item-tile',
    imports: [],
    templateUrl: './item-tile.component.html',
    styleUrl: './item-tile.component.scss',
})
export class ItemTileComponent implements OnInit {
    @Input() type: ItemType;

    imageService = inject(ImageService);

    image: string;

    ngOnInit() {
        this.image = this.imageService.getItemImage(this.type);
    }
}
