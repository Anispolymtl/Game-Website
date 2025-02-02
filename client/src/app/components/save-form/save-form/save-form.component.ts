import { Component, inject } from '@angular/core';
import { BoardService } from '@app/services/board-service/board.service';

@Component({
    selector: 'app-save-form',
    imports: [],
    templateUrl: './save-form.component.html',
    styleUrl: './save-form.component.scss',
})
export class SaveFormComponent {
    boardService = inject(BoardService);

    isValid = true;

    saveBoard() {
        this.isValid = this.boardService.saveBoard();
    }
}
