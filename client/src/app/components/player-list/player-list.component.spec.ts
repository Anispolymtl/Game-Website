import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardService } from '@app/services/board/board.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { DiceOption, GameMode } from '@common/enums';
import { Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Subject } from 'rxjs';
import { PlayerListComponent } from './player-list.component';

describe('PlayerListComponent', () => {
    const BOARD_SIZE = 10;

    let component: PlayerListComponent;
    let fixture: ComponentFixture<PlayerListComponent>;
    let playerServiceMock: jasmine.SpyObj<PlayerService>;
    let boardServiceMock: jasmine.SpyObj<BoardService>;
    let socketServiceMock: jasmine.SpyObj<SocketClientService>;
    let playerListSubject: Subject<Player[]>;

    const mockPlayers: Player[] = [
        {
            id: 'player1',
            name: 'Player 1',
            team: 'WIZARDS',
            score: 0,
            isOrganizer: false,
            isVirtual: false,
            isReady: false,
            isPlaying: false,
            isWinner: false,
            isActive: false,
            inventory: [],
            attributes: {
                speed: 5,
                health: 100,
                maxHealth: 100,
                attack: 10,
                defense: 5,
                movement: 3,
                action: 2,
                evade: 1,
                d4: DiceOption.NONE,
                d6: DiceOption.NONE,
            },
        },
        {
            id: 'player2',
            name: 'Player 2',
            team: 'WARRIORS',
            score: 0,
            isOrganizer: false,
            isVirtual: false,
            isReady: false,
            isPlaying: false,
            isWinner: false,
            isActive: false,
            inventory: [],
            attributes: {
                speed: 5,
                health: 100,
                maxHealth: 100,
                attack: 10,
                defense: 5,
                movement: 3,
                action: 2,
                evade: 1,
                d4: DiceOption.NONE,
                d6: DiceOption.NONE,
            },
        },
    ];

    beforeEach(async () => {
        playerListSubject = new Subject<Player[]>();
        playerServiceMock = jasmine.createSpyObj('PlayerService', ['getPlayerList'], {
            playerList$: playerListSubject.asObservable(),
            getPlayerList: mockPlayers,
        });

        boardServiceMock = jasmine.createSpyObj('BoardService', [], {
            size: [BOARD_SIZE, BOARD_SIZE],
            gameMode: GameMode.CTF,
        });

        socketServiceMock = jasmine.createSpyObj('SocketClientService', ['emit']);

        await TestBed.configureTestingModule({
            imports: [PlayerListComponent],
            providers: [
                { provide: PlayerService, useValue: playerServiceMock },
                { provide: BoardService, useValue: boardServiceMock },
                { provide: SocketClientService, useValue: socketServiceMock },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerListComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('initialization', () => {
        it('should initialize with correct game size', () => {
            fixture.detectChanges();
            expect(component.gameSize).toEqual([BOARD_SIZE, BOARD_SIZE]);
        });

        it('should initialize with player list from service', () => {
            const initialPlayers = [...mockPlayers];
            playerListSubject.next(initialPlayers);
            fixture.detectChanges();
            expect(component.playerList).toEqual(initialPlayers);
        });

        it('should set isCtfMode correctly based on board service', () => {
            fixture.detectChanges();
            expect(component.isCtfMode).toBeTrue();

            Object.defineProperty(boardServiceMock, 'gameMode', { get: () => GameMode.NORMAL });
            fixture = TestBed.createComponent(PlayerListComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
            expect(component.isCtfMode).toBeFalse();
        });

        it('should emit UpdatePlayersList event on init', () => {
            fixture.detectChanges();
            expect(socketServiceMock.emit).toHaveBeenCalledWith(SocketEvent.UpdatePlayersList);
        });
    });

    describe('player list updates', () => {
        it('should update player list when new data is received', () => {
            fixture.detectChanges();
            const newPlayers = [
                ...mockPlayers,
                {
                    id: 'player3',
                    name: 'Player 3',
                    team: 'WIZARDS',
                    score: 0,
                    isOrganizer: false,
                    isVirtual: false,
                    isReady: false,
                    isPlaying: false,
                    isWinner: false,
                    isActive: false,
                    inventory: [],
                    attributes: {
                        speed: 5,
                        health: 100,
                        maxHealth: 100,
                        attack: 10,
                        defense: 5,
                        movement: 3,
                        action: 2,
                        evade: 1,
                        d4: DiceOption.NONE,
                        d6: DiceOption.NONE,
                    },
                },
            ];
            playerListSubject.next(newPlayers as Player[]);
            fixture.detectChanges();
            expect(component.playerList).toEqual(jasmine.arrayContaining(newPlayers));
        });
    });

    describe('team management', () => {
        it('should correctly identify players by team', () => {
            const testPlayers = [...mockPlayers];
            playerListSubject.next(testPlayers);
            fixture.detectChanges();
            const wizardsTeam = component.playerList.filter((p) => p.team === 'WIZARDS');
            const warriorsTeam = component.playerList.filter((p) => p.team === 'WARRIORS');
            expect(wizardsTeam.length).toBe(1);
            expect(warriorsTeam.length).toBe(1);
            expect(wizardsTeam[0].name).toBe('Player 1');
            expect(warriorsTeam[0].name).toBe('Player 2');
        });
    });

    describe('cleanup', () => {
        it('should unsubscribe from playerList$ on destroy', () => {
            fixture.detectChanges();
            /* eslint-disable @typescript-eslint/no-explicit-any */
            const subscription = (component as any).playerListSubscription;
            spyOn(subscription, 'unsubscribe');
            component.ngOnDestroy();
            expect(subscription.unsubscribe).toHaveBeenCalled();
        });
    });
});
