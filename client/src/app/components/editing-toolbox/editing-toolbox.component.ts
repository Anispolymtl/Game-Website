import { Component, inject } from '@angular/core';
import { ToolComponent } from '@app/components/tool/tool.component';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { TileType } from '@common/constants';

@Component({
    selector: 'app-editing-toolbox',
    imports: [ToolComponent],
    templateUrl: './editing-toolbox.component.html',
    styleUrl: './editing-toolbox.component.scss',
    standalone: true,
})
export class EditingToolboxComponent {
    tileType: typeof TileType;
    private readonly paintingService: PaintingToolService;

    constructor() {
        this.tileType = TileType;
        this.paintingService = inject(PaintingToolService);

        this.paintingService.changeTool(TileType.BASE);
    }

    preventDefault(event: MouseEvent): void {
        event.preventDefault();
    }
}
