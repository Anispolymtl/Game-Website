import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit, WritableSignal, inject, signal } from '@angular/core';
import { ImageService } from '@app/services/image/image.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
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

    readonly defaultBoxShadow: string;

    toolSubscription: Subscription;
    tileDescription: string;
    tileTitle: string;

    image: string;
    typeName: WritableSignal<string>;
    backgroundColor: string;
    heldBoxShadow: string;
    hoveredToolName: string | null = null;

    private readonly imageService = inject(ImageService);
    private readonly paintService = inject(PaintingToolService);
    private readonly cdr = inject(ChangeDetectorRef);

    constructor() {
        this.defaultBoxShadow = '0px 8px 20px rgba(0, 0, 0, 0.3)';
        this.heldBoxShadow = this.defaultBoxShadow;
    }

    ngOnInit(): void {
        this.image = this.imageService.getTileImage(this.type);
        this.typeName = signal(TileType[this.type][0] + TileType[this.type].slice(1).toLocaleLowerCase());

        this.toolSubscription = this.paintService.getToolObservable.subscribe((val) => {
            if (val === this.type) this.backgroundColor = '#583c48';
            else this.backgroundColor = '#6c706c';
        });
    }

    ngOnDestroy(): void {
        if (this.toolSubscription) this.toolSubscription.unsubscribe();
    }

    onClick(): void {
        this.paintService.changeTool(this.type);
        this.heldBoxShadow = this.defaultBoxShadow;
        this.cdr.detectChanges();
    }

    onHover(name: string): void {
        this.hoveredToolName = name;
        this.tileDescription = TILE_TYPE_DESCRIPTIONS[this.type];
        this.tileTitle = TILE_TYPE_TITLE[this.type];
    }

    onMouseDown(): void {
        this.heldBoxShadow = 'none';
    }

    onMouseLeave(): void {
        this.heldBoxShadow = this.defaultBoxShadow;
        this.hoveredToolName = null;
        this.tileDescription = '';
        this.tileTitle = '';
    }
}
