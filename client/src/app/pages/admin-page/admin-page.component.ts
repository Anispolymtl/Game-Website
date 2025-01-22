import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPageTileComponent } from '@app/components/admin-page-tile/admin-page-tile.component';
import { GameInfo } from '@common/interfaces';

@Component({
    selector: 'app-admin-page',
    imports: [RouterLink, AdminPageTileComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})
export class AdminPageComponent {

    mockInputs : Array<GameInfo> = [{
      id: 0,
      image: "../../../assets/Logo.png",
      mode: "Capture the flag",
      modifDate: new Date(),
      visibility: true,
      name: "TITRE MAGNIFIQUE DU PREMIER",
      descriptionText: "Description",
      showDescription: false,
      size: [10, 10],
      board: [],
    },
    {
      id: 1,
      image: "../../../assets/Logo.png",
      mode: "Pay to win",
      modifDate: new Date(),
      visibility: true,
      name: "TITRE MAGNIFIQUE DU SECOND",
      descriptionText: "AHHHHHHHHHHHHhgfhfhgfhfghgfhfhfghfghgfhfghHHH",
      showDescription: false,
      size: [15, 15],
      board: [],
    },
    {
      id: 2,
      image: "../../../assets/Logo.png",
      mode: "Merge yo momma",
      modifDate: new Date(),
      visibility: true,
      name: "TITRE MAGNIFIQUE DU DERNIER",
      descriptionText: "AHHHHHHHHHHHHHHH",
      showDescription: false,
      size: [10, 10],
      board: [],
    },
    {
      id: 3,
      image: "../../../assets/Logo.png",
      mode: "Take your ice cream",
      modifDate: new Date(),
      visibility: true,
      name: "TITRE MAGNIFIQUE DU PERDANT",
      descriptionText: "AHHHHHHHHHHHHHHH",
      showDescription: false,
      size: [20, 20],
      board: [],
    },
    {
      id: 4,
      image: "../../../assets/Logo.png",
      mode: "Uninstall Sys32",
      modifDate: new Date(),
      visibility: true,
      name: "MANQUE D'INSPIRATION POUR LE TITRE",
      descriptionText: "AHHHHHHHHHHHHHHH",
      showDescription: false,
      size: [15, 15],
      board: [],
    },
    
  ]; 
}
