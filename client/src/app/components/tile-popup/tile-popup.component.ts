import { Component, inject } from '@angular/core';
import { TilePopupService } from '@app/services/tile-popup/tile-popup.service';

@Component({
    selector: 'app-tile-popup',
    imports: [],
    templateUrl: './tile-popup.component.html',
    styleUrl: './tile-popup.component.scss'
})
export class TilePopupComponent {
    popupService: TilePopupService;

    constructor() {
        this.popupService = inject(TilePopupService);
    }


}
