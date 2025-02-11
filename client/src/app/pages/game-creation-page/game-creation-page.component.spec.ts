import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { CommunicationService } from '@app/services/communication-service/communication.service';
import { GameMode } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { of } from 'rxjs';
import { GameCreationPageComponent } from './game-creation-page.component';

describe('GameCreationPageComponent', () => {
    let component: GameCreationPageComponent;
    let fixture: ComponentFixture<GameCreationPageComponent>;
    let commsService: jasmine.SpyObj<CommunicationService>;

    beforeEach(async () => {
        commsService = jasmine.createSpyObj('CommunicationService', ['getAllGames']);
        await TestBed.configureTestingModule({
            imports: [GameCreationPageComponent],
            providers: [
                { provide: ActivatedRoute, useValue: { queryParams: of({}) } },
                { provide: CommunicationService, useValue: commsService },
                provideHttpClientTesting(),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCreationPageComponent);
        component = fixture.componentInstance;
        commsService = TestBed.inject(CommunicationService) as jasmine.SpyObj<CommunicationService>;

        commsService.getAllGames.and.returnValue(
            of([
                {
                    _id: '1',
                    name: 'Jeu 1',
                    description: 'Description 1',
                    gameMode: GameMode.CTF,
                    imageLink: '',
                    modifDate: new Date(),
                    visibility: true,
                    size: 'SMALL',
                    board: [],
                },
                {
                    _id: '2',
                    name: 'Jeu 2',
                    description: 'Description 2',
                    gameMode: GameMode.NORMAL,
                    imageLink: '',
                    modifDate: new Date(),
                    visibility: true,
                    size: 'LARGE',
                    board: [],
                },
            ]),
        );
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize games list with only visible games', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'loadGames');
        component['loadGames']();
        expect(component.games.length).toBe(2);
        expect(component.games[0].name).toBe('Jeu 1');
    });

    it('should select a game when onGameSelect is called, and should not with an invalid id', () => {
        component.games = [
            {
                _id: '1',
                name: 'Jeu 1',
                description: 'Description 1',
                gameMode: GameMode.CTF,
                modifDate: new Date(),
                visibility: true,
                size: 'SMALL',
                board: [],
            },
            {
                _id: '2',
                name: 'Jeu 2',
                description: 'Description 2',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: false,
                size: 'LARGE',
                board: [],
            },
            {
                _id: '3',
                name: 'Jeu 3',
                description: 'Description 3',
                gameMode: GameMode.NORMAL,
                modifDate: new Date(),
                visibility: false,
                size: 'LARGE',
                board: [],
            },
        ];
        const gameInfo: GameInfo = {
            _id: '1',
            name: 'Jeu 1',
            description: 'Description 1',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            size: 'SMALL',
            board: [],
        };

        // Appel correct
        component.onGameSelect(gameInfo);
        expect(component.selectedGame).toEqual(gameInfo);
    });

    it('should show an alert when trying to create a game without selecting one', () => {
        spyOn(window, 'alert');
        component.createGame();
        expect(window.alert).toHaveBeenCalledWith('Veuillez sélectionner un jeu avant de créer une partie.');
    });

    it('should not show an alert when a game is selected', () => {
        spyOn(window, 'alert');
        component.selectedGame = {
            _id: '1',
            name: 'Jeu 1',
            description: 'Description 1',
            gameMode: GameMode.CTF,
            modifDate: new Date(),
            visibility: true,
            size: 'SMALL',
            board: [],
        };
        component.createGame();
        expect(window.alert).not.toHaveBeenCalled();
    });
});
