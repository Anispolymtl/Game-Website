import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, WritableSignal, inject, signal, OnDestroy } from '@angular/core';
import { ImageService } from '@app/services/image-service/image.service';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { TILE_TYPE_DESCRIPTIONS, TILE_TYPE_TITLE, TileType } from '@common/constants';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-tool',
    imports: [CommonModule],
    templateUrl: './tool.component.html',
    styleUrl: './tool.component.scss',
    standalone: true,
})
export class ToolComponent implements OnInit, OnDestroy {
    @Input() type: TileType;
    @Input() name: string;

    readonly defaultBoxShadow: string = '0px 8px 20px rgba(0, 0, 0, 0.3)';

    toolSubscription: Subscription;

    imageService = inject(ImageService);
    paintService = inject(PaintingToolService);

    tileDescription: string;
    tileTitle: string;

    image: string;
    typeName: WritableSignal<string>;
    backgroundColor: string;
    heldBoxShadow: string = this.defaultBoxShadow;
    hoveredToolName: string | null = null;

    ngOnInit() {
        this.image = this.imageService.getTileImage(this.type);
        this.typeName = signal(TileType[this.type][0] + TileType[this.type].slice(1).toLocaleLowerCase());

        this.toolSubscription = this.paintService.getToolObservable.subscribe((val) => {
            if (val === this.type) this.backgroundColor = '#583c48';
            else this.backgroundColor = '#6c706c';
        });
    }

    ngOnDestroy() {
        if (this.toolSubscription) this.toolSubscription.unsubscribe();
    }

    onClick() {
        this.paintService.changeTool(this.type);
        this.heldBoxShadow = this.defaultBoxShadow;
    }

    onHover(name: string) {
        this.hoveredToolName = name;
        this.tileDescription = TILE_TYPE_DESCRIPTIONS[this.type];
        this.tileTitle = TILE_TYPE_TITLE[this.type];
    }

    onMouseDown() {
        this.heldBoxShadow = 'none';
    }

    onMouseLeave() {
        this.heldBoxShadow = this.defaultBoxShadow;
        this.hoveredToolName = null;
        this.tileDescription = '';
        this.tileTitle = '';
    }
}
