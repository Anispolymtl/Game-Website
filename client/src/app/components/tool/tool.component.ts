import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, Input, OnDestroy, OnInit, WritableSignal, inject, signal } from '@angular/core';
import { ImageService } from '@app/services/image/image.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { TILE_TYPE_DESCRIPTIONS, TILE_TYPE_TITLE } from '@common/constants';
import { TileType } from '@common/enums';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-tool',
    imports: [CommonModule],
    templateUrl: './tool.component.html',
    styleUrl: './tool.component.scss',
    standalone: true,
})
export class ToolComponent implements OnInit, OnDestroy {
    @Input() type: TileType = TileType.BASE;
    @Input() name: string = '';

    tileDescription: string;
    tileTitle: string;

    image: string;
    typeName: WritableSignal<string>;
    backgroundColor: string;
    heldBoxShadow: string;
    hoveredToolName: string | null;

    readonly defaultBoxShadow: string;

    private toolSubscription: Subscription;
    private readonly imageService: ImageService;
    private readonly paintService: PaintingToolService;
    private readonly cdr: ChangeDetectorRef;

    constructor() {
        this.imageService = inject(ImageService);
        this.paintService = inject(PaintingToolService);
        this.cdr = inject(ChangeDetectorRef);

        this.hoveredToolName = null;
        this.defaultBoxShadow = '0px 8px 20px rgba(0, 0, 0, 0.3)';
        this.heldBoxShadow = this.defaultBoxShadow;
        this.backgroundColor = '';
    }

    ngOnInit(): void {
        this.image = this.imageService.getTileImage(this.type);
        this.typeName = signal(TileType[this.type][0] + TileType[this.type].slice(1).toLocaleLowerCase());

        this.toolSubscription = this.paintService.getToolObservable.subscribe((val) => {
            if (val === this.type) this.backgroundColor = '#583c48';
            else this.backgroundColor = '#6c706c';
            this.cdr.detectChanges();
        });
    }

    ngOnDestroy(): void {
        if (this.toolSubscription) {
            this.toolSubscription.unsubscribe();
        }
    }

    onClick(): void {
        this.paintService.changeTool(this.type);
        this.heldBoxShadow = this.defaultBoxShadow;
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
