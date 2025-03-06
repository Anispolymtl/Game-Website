import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [],
})
export class MainPageComponent {
    readonly title: string = 'DUNGEONS OF MYSTERY';
    private readonly router = inject(Router);

    navigateToAdminPage(): void {
        this.router.navigate(['/admin-page']);
    }

    navigateToGamePage(): void {
        this.router.navigate(['/game-creation']);
    }

    naviguateToJoinPage(): void {
        this.router.navigate(['/join']);
    }
}
