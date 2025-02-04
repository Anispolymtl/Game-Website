import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ErrorLogComponent } from '@app/components/error-log/error-log.component';
import { BoardService } from '@app/services/board-service/board.service';
import { MAX_DESCRIPTION_CHARACTERS, MAX_NAME_CHARACTERS } from '@common/constants';
import { Log } from '@common/interfaces';

@Component({
    selector: 'app-save-form',
    imports: [ErrorLogComponent, CommonModule],
    templateUrl: './save-form.component.html',
    styleUrl: './save-form.component.scss',
})
export class SaveFormComponent {
    boardService = inject(BoardService);

    isValid = true;
    logs: Log[] = [];

    maxDescriptionCharacters = MAX_DESCRIPTION_CHARACTERS;

    maxNameCharacters = MAX_NAME_CHARACTERS;

    saveBoard(event: SubmitEvent) {
        event.preventDefault();

        const form = event.target as HTMLFormElement;
        const formData = new FormData(form);

        const name = formData.get('name') as string;
        const description = formData.get('description') as string;

        this.logs = this.boardService.saveBoard(name, description);
    }

    resetBoard() {
        this.boardService.resetBoard();
        this.logs = [];
    }
}
