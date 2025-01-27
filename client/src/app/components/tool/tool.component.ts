import { CommonModule } from '@angular/common';
import { Component, Input, WritableSignal, inject, signal, OnInit } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { TileType } from '@common/constants';

@Component({
    selector: 'app-tool',
    imports: [CommonModule],
    templateUrl: './tool.component.html',
    styleUrl: './tool.component.scss',
    standalone: true,
})
export class ToolComponent implements OnInit {
    @Input() type: TileType;

    readonly defaultBoxShadow: string = '0px 8px 20px rgba(0, 0, 0, 0.3)';

    imageService = inject(ImageService);
    paintService = inject(PaintingToolService);

    image: string;
    typeName: WritableSignal<string>;
    backgroundColor: string;
    heldBoxShadow: string = this.defaultBoxShadow;

    ngOnInit() {
        this.image = this.imageService.getTileImage(this.type);
        this.typeName = signal(TileType[this.type][0] + TileType[this.type].slice(1).toLocaleLowerCase());

        this.paintService.getToolObservable.subscribe((val) => {
            if (val === this.type) this.backgroundColor = '#583c48';
            else this.backgroundColor = '#6c706c';
        });
    }

    onClick() {
        this.paintService.changeTool(this.type);
        this.heldBoxShadow = this.defaultBoxShadow;
    }

    onMouseDown() {
        this.heldBoxShadow = 'none';
    }

    onMouseLeave() {
        this.heldBoxShadow = this.defaultBoxShadow;
    }
}
