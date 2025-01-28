import { Component } from '@angular/core';

@Component({
  selector: 'app-new-game-popup',
  imports: [],
  templateUrl: './new-game-popup.component.html',
  styleUrl: './new-game-popup.component.scss'
})
export class NewGamePopupComponent {
  displaySizeText: String = "";
  displayPlayerCountText: String = "";
  displayItemsCountText: String = "";

  handleModeSelection(event: {}) {

  }

  handleSizeSelection(event: any) {
    const selectedValue = event.target.value;
    
    // Similar to a switch statement in C++
    switch(selectedValue) {
      case 'Petite':
        this.displaySizeText = '10 x 10';
        this.displayPlayerCountText = '2 joueurs';
        this.displayItemsCountText = '2 items'
        break;
      case 'Moyenne':
        this.displaySizeText = '15 x 15';
        this.displayPlayerCountText = '2-4 joueurs';
        this.displayItemsCountText = '2-4 items'
        break;
      case 'Grande':
        this.displaySizeText = '20 x 20';
        this.displayPlayerCountText = '2-6 joueurs';
        this.displayItemsCountText = '2-6 items'
        break;
    }
  }
}
