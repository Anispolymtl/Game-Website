import { Component, EventEmitter, Output } from '@angular/core';
//import { BoardService } from '@app/services/board-service/board.service';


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

  size: [number, number] = [0,0];
  selectedMode: String = '';



  @Output() cancelled = new EventEmitter<{ isCanceled: boolean}>();

  // constructor(private boardService: BoardService) { }

  handleModeSelection(event: any) {
    this.selectedMode = event.target.value;
  }

  handleCancel() {
    this.cancelled.emit({
      isCanceled: true,
    });
  }

  handleSizeSelection(event: any) {
    const selectedValue = event.target.value;
    
    switch(selectedValue) {
      case 'SMALL':
        this.displaySizeText = '10 x 10';
        this.displayPlayerCountText = '2 joueurs';
        this.displayItemsCountText = '2 items'
        this.size = [10,10];
        break;
      case 'MEDIUM':
        this.displaySizeText = '15 x 15';
        this.displayPlayerCountText = '2-4 joueurs';
        this.displayItemsCountText = '2-4 items';
        this.size = [15,15];
        break;
      case 'LARGE':
        this.displaySizeText = '20 x 20';
        this.displayPlayerCountText = '2-6 joueurs';
        this.displayItemsCountText = '2-6 items';
        this.size = [20,20];
        break;
    }
  }

  onSubmit() {
    // send the board size and game mode to the service
    // this.boardService.updateGameSettings({
    //   mapSize: this.size,
    //   gameMode: this.selectedMode
    // });
    
    // close the popup
    this.handleCancel();
  }
}
