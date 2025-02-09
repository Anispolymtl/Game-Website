import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { GameCreationPageComponent } from './game-creation-page.component';
import { of } from 'rxjs';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { HttpClientTestingModule } from '@angular/common/http/testing';

describe('GameCreationPageComponent', () => {
    let component: GameCreationPageComponent;
    let fixture: ComponentFixture<GameCreationPageComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [GameCreationPageComponent, HttpClientTestingModule],
            providers: [{ provide: ActivatedRoute, useValue: { queryParams: of({}) } }, AdminPageService],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCreationPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    // it('should initialize games list with only visible games', () => {
    //     component.games = [
    //         { id: 1, name: 'Jeu 1', description: 'Description 1', visible: true },
    //         { id: 2, name: 'Jeu 2', description: 'Description 2', visible: false },
    //     ];
    //     component.loadGames();
    //     expect(component.games.length).toBe(1);
    //     expect(component.games[0].name).toBe('Jeu 1');
    // });

    // it('should select a game when onGameSelect is called', () => {
    //     const event = { target: { value: '1' } } as unknown as Event;
    //     component.onGameSelect(event);
    //     expect(component.selectedGame).toEqual({ id: 1, name: 'Jeu 1', description: 'Description du Jeu 1', visible: true });
    // });

    // it('should not select a game when onGameSelect is called with an invalid id', () => {
    //     component.games = [
    //         { id: 1, name: 'Jeu 1', description: 'Description 1', visible: true },
    //         { id: 2, name: 'Jeu 2', description: 'Description 2', visible: false },
    //     ];
    //     const event = { target: { value: '3' } } as unknown as Event;
    //     component.onGameSelect(event);
    //     expect(component.selectedGame).toEqual(null);
    // });

    it('should show an alert when trying to create a game without selecting one', () => {
        spyOn(window, 'alert');
        component.createGame();
        expect(window.alert).toHaveBeenCalledWith('Veuillez sélectionner un jeu avant de créer une partie.');
    });

    // it('should not show an alert when a game is selected', () => {
    //     spyOn(window, 'alert');
    //     component.selectedGame = { id: 1, name: 'Jeu 1', description: 'Description du Jeu 1', visible: true };
    //     component.createGame();
    //     expect(window.alert).not.toHaveBeenCalled();
    // });
});
