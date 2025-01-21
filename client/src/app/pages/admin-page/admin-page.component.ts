import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPageTileComponent } from '@app/components/admin-page-tile/admin-page-tile.component';

@Component({
    selector: 'app-admin-page',
    imports: [RouterLink, AdminPageTileComponent],
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.scss',
})
export class AdminPageComponent {
    mockInputs = [''];
    
}
