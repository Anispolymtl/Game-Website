import { Component } from '@angular/core';
import { TILE_TYPE } from 'src/constants';
import { ToolComponent } from '../tool/tool.component';

@Component({
    selector: 'app-editing-toolbox',
    imports: [ToolComponent],
    templateUrl: './editing-toolbox.component.html',
    styleUrl: './editing-toolbox.component.scss'
})
export class EditingToolboxComponent {
    toolValues: TILE_TYPE[] = Object.values(TILE_TYPE)
        .filter(value => !isNaN(Number(value))) as TILE_TYPE[];
}