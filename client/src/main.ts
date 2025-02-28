import { provideHttpClient } from '@angular/common/http';
import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { Routes, provideRouter, withHashLocation } from '@angular/router';
import { AdminPageComponent } from '@app/pages/admin-page/admin-page.component';
import { AppComponent } from '@app/pages/app/app.component';
import { CreationFormPageComponent } from '@app/pages/creation-form-page/creation-form-page.component';
import { EditingPageComponent } from '@app/pages/editing-page/editing-page.component';
import { GameCreationPageComponent } from '@app/pages/game-creation-page/game-creation-page.component';
import { MainPageComponent } from '@app/pages/main-page/main-page.component';
import { WaitPageComponent } from '@app/pages/wait-page/wait-page.component';
import { environment } from './environments/environment';
import { SERVER_URL } from '@common/constants';
import { io, Socket } from 'socket.io-client';

if (environment.production) {
    enableProdMode();
}

const routes: Routes = [
    { path: '', redirectTo: '/home', pathMatch: 'full' },
    { path: 'home', component: MainPageComponent },
    { path: 'admin-page', component: AdminPageComponent },
    { path: 'game-creation', component: GameCreationPageComponent },
    { path: 'creation-form', component: CreationFormPageComponent },
    { path: 'wait', component: WaitPageComponent },
    { path: 'edit/:id', component: EditingPageComponent },
    { path: 'edit', component: EditingPageComponent },
    { path: '**', redirectTo: '/home' },
];

bootstrapApplication(AppComponent, {
    providers: [
        provideHttpClient(),
        provideRouter(routes, withHashLocation()),
        provideAnimations(),
        {
            provide: Socket,
            useFactory: () => io(SERVER_URL, { transports: ['websocket'] })
        }
    ],
});
