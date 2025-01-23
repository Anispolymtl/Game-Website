import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPageTileComponent } from '@app/components/admin-page-tile/admin-page-tile.component';
import { GameInfo } from '@common/interfaces';
import { Dimensions } from '@common/constants';


@Component({
    selector: 'app-admin-page',
    imports: [RouterLink, AdminPageTileComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})
export class AdminPageComponent {

    mockInputs: GameInfo[] = [
        {
            id: 0,
            image: '../../../assets/logo.png',
            mode: 'Capture the flag',
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU PREMIER',
            descriptionText: 'Description',
            showDescription: false,
            size: Dimensions.SMALL,
            board: [],
        },
        {
            id: 1,
            image: '../../../assets/logo.png',
            mode: 'Pay to win',
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU SECOND',
            descriptionText: 'AHHHHHHHHHHHHhgfhfhgfhfghgfhfhfghfghgfhfghHHH',
            showDescription: false,
            size: Dimensions.MEDIUM,
            board: [],
        },
        {
            id: 2,
            image: '../../../assets/logo.png',
            mode: 'Merge yo momma',
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU DERNIER',
            descriptionText: 'AHHHHHHHHHHHHHHH',
            showDescription: false,
            size: Dimensions.LARGE,
            board: [],
        },
        {
            id: 3,
            image: '../../../assets/logo.png',
            mode: 'Take your ice cream',
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU PERDANT',
            descriptionText: 'AHHHHHHHHHHHHHHH',
            showDescription: false,
            size: Dimensions.LARGE,
            board: [],
        },
        {
            id: 4,
            image: '../../../assets/logo.png',
            mode: 'Uninstall Sys32',
            modifDate: new Date(),
            visibility: true,
            name: "MANQUE D'INSPIRATION POUR LE TITRE",
            descriptionText: 'AHHHHHHHHHHHHHHH',
            showDescription: false,
            size: Dimensions.MEDIUM,
            board: [],
        },
    ];
}
