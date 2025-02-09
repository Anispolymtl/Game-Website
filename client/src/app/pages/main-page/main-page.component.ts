import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
    selector: 'app-main-page',
    templateUrl: './main-page.component.html',
    styleUrls: ['./main-page.component.scss'],
    imports: [],
})
export class MainPageComponent {
    router = inject(Router);
    readonly title: string = 'DUNGEONS OF MYSTERY';

    naviguateToAdminPage() {
        this.router.navigate(['/admin-page']);
    }

    naviguateToGamePage() {
        this.router.navigate(['/game-creation']);
    }
}
