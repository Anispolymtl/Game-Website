import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Routes, withHashLocation } from '@angular/router';
import { AdminPageComponent } from '@app/pages/admin-page/admin-page.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CreationFormPageComponent } from '@app/pages/creation-form-page/creation-form-page.component';
import { EditingPageComponent } from '@app/pages/editing-page/editing-page.component';
import { GameCreationPageComponent } from '@app/pages/game-creation-page/game-creation-page.component';
import { GamePageComponent } from '@app/pages/game-page/game-page.component';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { WaitPageComponent } from '@app/pages/wait-page/wait-page.component';
import { environment } from './environments/environment';
import { AccessCodePopupComponent } from '@app/components/access-code-popup/access-code-popup.component';


if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: '/home', pathMatch: 'full' },
    { path: 'home', component: MainPageComponent },
    { path: 'admin-page', component: AdminPageComponent },
    { path: 'game-creation', component: GameCreationPageComponent },
    { path: 'creation-form', component: CreationFormPageComponent },
    { path: 'join', component: AccessCodePopupComponent },
    { path: 'wait/:id', component: WaitPageComponent },
    { path: 'edit/:id', component: EditingPageComponent },
    { path: 'edit', component: EditingPageComponent },
    { path: 'game', component: GamePageComponent },
    { path: '**', redirectTo: '/home' },
];

bootstrapApplication(AppComponent, {
    providers: [
        provideHttpClient(),
        provideRouter(routes, withHashLocation()),
        provideAnimations(),
    ],
});
