import { Component, inject, OnInit } from '@angular/core';
import { ToolComponent } from '@app/components/tool/tool.component';
import { PaintingToolService } from '@app/services/painting-service/painting-tool.service';
import { TileType } from '@common/constants';

@Component({
    selector: 'app-editing-toolbox',
    imports: [ToolComponent],
    templateUrl: './editing-toolbox.component.html',
    styleUrl: './editing-toolbox.component.scss',
    standalone: true,
})
export class EditingToolboxComponent implements OnInit {
    tileType = TileType;

    toolValues: TileType[] = Object.values(TileType).filter((value) => !isNaN(Number(value))) as TileType[];

    private readonly paintingService: PaintingToolService;

    constructor() {
        this.paintingService = inject(PaintingToolService);
    }

    ngOnInit() {
        this.paintingService.changeTool(TileType.BASE);
    }

    preventDefault(event: MouseEvent) {
        event.preventDefault();
    }
}
