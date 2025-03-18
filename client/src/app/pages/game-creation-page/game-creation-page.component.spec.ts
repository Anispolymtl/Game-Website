// import { provideHttpClientTesting } from '@angular/common/http/testing';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { ActivatedRoute } from '@angular/router';
// import { CommunicationService } from '@app/services/communication/communication.service';
// import { GameMode } from '@common/constants';
// import { GameInfo, Log } from '@common/interfaces';
// import { of, BehaviorSubject } from 'rxjs';
// import { GameCreationPageComponent } from './game-creation-page.component';
// import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';

// describe('GameCreationPageComponent', () => {
//     let component: GameCreationPageComponent;
//     let fixture: ComponentFixture<GameCreationPageComponent>;
//     let commsService: jasmine.SpyObj<CommunicationService>;
//     let notificationPopupService: jasmine.SpyObj<NotificationPopupService>;

//     beforeEach(async () => {
//         commsService = jasmine.createSpyObj('CommunicationService', ['getAllGames']);
//         notificationPopupService = jasmine.createSpyObj('NotificationPopupService', ['showError'], {
//             errorLog$: new BehaviorSubject<Log>({ title: '', errors: [] }).asObservable(),
//         });
//         await TestBed.configureTestingModule({
//             imports: [GameCreationPageComponent],
//             providers: [
//                 { provide: ActivatedRoute, useValue: { queryParams: of({}) } },
//                 { provide: CommunicationService, useValue: commsService },
//                 { provide: NotificationPopupService, useValue: notificationPopupService },
//                 provideHttpClientTesting(),
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(GameCreationPageComponent);
//         component = fixture.componentInstance;
//         commsService = TestBed.inject(CommunicationService) as jasmine.SpyObj<CommunicationService>;
//         notificationPopupService = TestBed.inject(NotificationPopupService) as jasmine.SpyObj<NotificationPopupService>;

//         commsService.getAllGames.and.returnValue(
//             of([
//                 {
//                     _id: '1',
//                     name: 'Jeu 1',
//                     description: 'Description 1',
//                     gameMode: GameMode.CTF,
//                     modifDate: new Date(),
//                     visibility: true,
//                     size: 'SMALL',
//                     board: [],
//                 },
//                 {
//                     _id: '2',
//                     name: 'Jeu 2',
//                     description: 'Description 2',
//                     gameMode: GameMode.NORMAL,
//                     modifDate: new Date(),
//                     visibility: true,
//                     size: 'LARGE',
//                     board: [],
//                 },
//             ]),
//         );
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should initialize games list with only visible games', () => {
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         spyOn<any>(component, 'loadGames').and.callThrough();
//         component['loadGames']();
//         expect(component.games.length).toBe(2);
//     });

//     it('should select a game when onGameSelect is called', () => {
//         component.games = [
//             {
//                 _id: '1',
//                 name: 'Jeu 1',
//                 description: 'Description 1',
//                 gameMode: GameMode.CTF,
//                 modifDate: new Date(),
//                 visibility: true,
//                 size: 'SMALL',
//                 board: [],
//             },
//             {
//                 _id: '2',
//                 name: 'Jeu 2',
//                 description: 'Description 2',
//                 gameMode: GameMode.NORMAL,
//                 modifDate: new Date(),
//                 visibility: false,
//                 size: 'LARGE',
//                 board: [],
//             },
//             {
//                 _id: '3',
//                 name: 'Jeu 3',
//                 description: 'Description 3',
//                 gameMode: GameMode.NORMAL,
//                 modifDate: new Date(),
//                 visibility: false,
//                 size: 'LARGE',
//                 board: [],
//             },
//         ];
//         const gameInfo: GameInfo = {
//             _id: '1',
//             name: 'Jeu 1',
//             description: 'Description 1',
//             gameMode: GameMode.CTF,
//             modifDate: new Date(),
//             visibility: true,
//             size: 'SMALL',
//             board: [],
//         };

//         component.onGameSelect(gameInfo);
//         expect(component.selectedGame).toEqual(gameInfo);
//     });

//     it('should show an error popup when trying to create a game without selecting one', () => {
//         const errorLog: Log = {
//             title: 'Erreur de création de partie',
//             errors: ['Veuillez sélectionner un jeu avant de créer une partie.'],
//         };
//         component.createGame();
//         expect(notificationPopupService.showError).toHaveBeenCalledWith(errorLog);
//     });

//     it('should navigate to creation-form when a game is selected', () => {
//         // Arrange : définir un jeu sélectionné
//         component.selectedGame = {
//             _id: '123',
//             name: 'Test Game',
//             description: 'A test game',
//             gameMode: GameMode.NORMAL,
//             modifDate: new Date(),
//             visibility: true,
//             size: 'LARGE',
//             board: [],
//         };

//         const routerSpy = spyOn(component['router'], 'navigate');

//         component.createGame();

//         expect(routerSpy).toHaveBeenCalledWith(['/creation-form'], { queryParams: { gameId: '123' } });
//     });
// });
