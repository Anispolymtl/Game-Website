import { CommonModule } from '@angular/common';
import { HttpStatusCode } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ErrorLogComponent } from '@app/components/error-log/error-log.component';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { BoardService } from '@app/services/board/board.service';
import { MAX_DESCRIPTION_CHARACTERS, MAX_NAME_CHARACTERS } from '@common/constants';
import { Log } from '@common/interfaces';

@Component({
    selector: 'app-save-form',
    imports: [ErrorLogComponent, CommonModule, FormsModule],
    templateUrl: './save-form.component.html',
    styleUrl: './save-form.component.scss',
})
export class SaveFormComponent implements OnInit {
    name: string;
    description: string;

    isValid: boolean;
    logs: Log[];

    isResetting = false;
    maxDescriptionCharacters: number;

    maxNameCharacters: number;
    readonly adminPageService = inject(AdminPageService);
    private readonly boardService = inject(BoardService);

    constructor() {
        this.isValid = true;
        this.logs = [];
        this.maxDescriptionCharacters = MAX_DESCRIPTION_CHARACTERS;
        this.maxNameCharacters = MAX_NAME_CHARACTERS;
    }

    constructor() {
        this.isValid = true;
        this.logs = [];
    }

    ngOnInit(): void {
        this.name = this.boardService.name;
        this.description = this.boardService.description;
    }

    saveBoard(event: SubmitEvent): void {
        event.preventDefault();
        if (!this.adminPageService.isSaving) {
            this.adminPageService.isSaving = true;

            const form = event.target as HTMLFormElement;
            const formData = new FormData(form);

            const name = formData.get('name') as string;
            const description = formData.get('description') as string;

            this.boardService.saveGameInfo(name, description).subscribe({
                next: (res) => {
                    this.boardService.setGameId(res.id);
                    this.boardService.screenshotBoard();
                    // navigate in boardcomponent- screenshot();
                },
                error: (error) => {
                    if (error.status === HttpStatusCode.BadRequest) this.logs = error.error.logs as Log[];
                    this.adminPageService.isSaving = false;
                },
            });
        }
    }

    resetBoard(): void {
        // if (!this.isResetting) {
        // this.isResetting = true;
        this.boardService.resetBoard();
        this.logs = [];
        this.name = this.boardService.name;
        this.description = this.boardService.description;
        // }
        // this.isResetting = false;
    }
}
