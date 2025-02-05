import { Component } from '@angular/core';
import { ToolComponent } from '@app/components/tool/tool.component';
import { TileType } from '@common/constants';

@Component({
    selector: 'app-editing-toolbox',
    imports: [ToolComponent],
    templateUrl: './editing-toolbox.component.html',
    styleUrl: './editing-toolbox.component.scss',
    standalone: true,
})
export class EditingToolboxComponent {
    tileType = TileType;

    toolValues: TileType[] = Object.values(TileType).filter((value) => !isNaN(Number(value))) as TileType[];

    preventDefault(event: MouseEvent) {
        event.preventDefault();
    }
}
