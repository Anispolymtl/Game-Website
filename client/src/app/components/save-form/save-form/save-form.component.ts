import { CommonModule } from '@angular/common';
import { HttpStatusCode } from '@angular/common/http';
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

        this.boardService.saveGameInfo(name, description).subscribe({
            next: (res) => {
                console.log(JSON.stringify(res));
                this.adminPageService.saveGame();
                this.boardService.setGameId(res.id);
                this.boardService.screenshotBoard();
            },
            error: (error) => {
                console.log(JSON.stringify(error.error));
                if (error.status === HttpStatusCode.BadRequest) this.logs = error.error.logs as Log[];
            },
        });
    }

    resetBoard() {
        this.boardService.resetBoard();
        this.logs = [];
    }
}
