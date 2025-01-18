import { CommonModule } from '@angular/common';
import { Component, Input, WritableSignal, inject, signal } from '@angular/core';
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
    readonly DEFAULT_BOX_SHADOW: string = "0px 8px 20px rgba(0, 0, 0, 0.3)"

    @Input() type: TILE_TYPE;
    imageService = inject(ImageService);
    paintService = inject(PaintingToolService);

    image: string;
    typeName: WritableSignal<string>;
    backgroundColor: string;
    heldBoxShadow: string = this.DEFAULT_BOX_SHADOW;

    ngOnInit() {
        this.image = this.imageService.getTileImage(this.type);
        this.typeName = signal(TILE_TYPE[this.type][0] + TILE_TYPE[this.type].slice(1).toLocaleLowerCase());

        this.paintService.getToolObservable.subscribe((val) => {
            if (val === this.type)
                this.backgroundColor = "#583c48";
            else
                this.backgroundColor = "#6c706c";
        });
    }

    onClick() {
        this.paintService.changeTool(this.type);
        this.heldBoxShadow = this.DEFAULT_BOX_SHADOW;
    }

    onMouseDown() {
        this.heldBoxShadow = "none";
    }

    onMouseLeave() {
        this.heldBoxShadow = this.DEFAULT_BOX_SHADOW;
    }
}
