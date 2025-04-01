import { Injectable } from '@angular/core';

@Injectable({
    providedIn: 'root',
})
export class TilePopupService {
    popupImageLink: string;
    popupTitle: string;
    popupDescription: string;

    constructor() {
        this.popupImageLink = '';
        this.popupTitle = '';
        this.popupDescription = '';
    }

    setPopup(title: string | null, description: string | null, imageLink: string | null): void {
        this.popupTitle = title ? title : '';
        this.popupDescription = description ? description : '';
        this.popupImageLink = imageLink ? imageLink : '';
    }
}
