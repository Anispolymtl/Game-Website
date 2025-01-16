import { CommonModule } from '@angular/common';
import { Component, Input, inject } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { TILE_TYPE } from 'src/constants';

@Component({
    selector: 'app-tool',
    imports: [CommonModule],
    templateUrl: './tool.component.html',
    styleUrl: './tool.component.scss',
    standalone: true,
})
export class ToolComponent {
    @Input() type: TILE_TYPE;
    imageService = inject(ImageService);
    paintService = inject(PaintingToolService);

    image: string;
    typeName: string;
    color: string = "#bfbdbd";

    ngOnInit() {
        this.image = this.imageService.getTileImage(this.type);
        this.typeName = TILE_TYPE[this.type][0] + TILE_TYPE[this.type].slice(1).toLocaleLowerCase();
    }

    onClick() {
        this.paintService.changeTool(this.type);
    }
}
