import { Component, inject, Input } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';
import { ItemType } from '@common/constants';

@Component({
    selector: 'app-item-tile',
    imports: [],
    templateUrl: './item-tile.component.html',
    styleUrl: './item-tile.component.scss',
})
export class ItemTileComponent {
    @Input() type: ItemType;

    imageService = inject(ImageService);

    image: string;

    ngOnInit() {
        this.image = this.imageService.getItemImage(this.type);
    }
}
