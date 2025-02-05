import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ErrorLogComponent } from '@app/components/error-log/error-log.component';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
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
    adminPageService = inject(AdminPageService);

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

        this.logs = this.boardService.saveBoardLogs(name, description);

        if (this.logs.length === 0) {
            const game = this.boardService.saveBoardGame(name, description);
            this.adminPageService.saveGame(game);
        }
    }

    resetBoard() {
        this.boardService.resetBoard();
        this.logs = [];
    }
}
