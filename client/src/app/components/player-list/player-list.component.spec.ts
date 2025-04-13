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
    const RANDOM_VALUE = 0.5;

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
            const initialPlayers = [...mockPlayers]; // Create a copy of mockPlayers
            playerListSubject.next(initialPlayers); // Update the subject with initial players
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
            const testPlayers = [...mockPlayers]; // Use only the initial mock players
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

    describe('orderPlayerList', () => {
        it('should sort players by speed in descending order', () => {
            fixture.detectChanges();

            // Create players with different speeds
            const testPlayers: Player[] = [
                { ...mockPlayers[0], id: 'player1', attributes: { ...mockPlayers[0].attributes, speed: 3 } },
                { ...mockPlayers[0], id: 'player2', attributes: { ...mockPlayers[0].attributes, speed: 7 } },
                { ...mockPlayers[0], id: 'player3', attributes: { ...mockPlayers[0].attributes, speed: 5 } },
            ];

            const sortedPlayers = component.orderPlayerList(testPlayers);

            expect(sortedPlayers[0].id).toBe('player2'); // Speed 7
            expect(sortedPlayers[1].id).toBe('player3'); // Speed 5
            expect(sortedPlayers[2].id).toBe('player1'); // Speed 3
        });

        it('should use randomValue as tiebreaker when speeds are equal', () => {
            fixture.detectChanges();

            // Create players with same speed but different randomValues
            const testPlayers: Player[] = [
                {
                    ...mockPlayers[0],
                    id: 'player1',
                    attributes: {
                        ...mockPlayers[0].attributes,
                        speed: 5,
                        randomValue: 0.8,
                    },
                },
                {
                    ...mockPlayers[0],
                    id: 'player2',
                    attributes: {
                        ...mockPlayers[0].attributes,
                        speed: 5,
                        randomValue: 0.3,
                    },
                },
                {
                    ...mockPlayers[0],
                    id: 'player3',
                    attributes: {
                        ...mockPlayers[0].attributes,
                        speed: 5,
                        randomValue: 0.5,
                    },
                },
            ];

            const sortedPlayers = component.orderPlayerList(testPlayers);

            // Should be sorted by randomValue (ascending)
            expect(sortedPlayers[0].id).toBe('player2'); // randomValue 0.3
            expect(sortedPlayers[1].id).toBe('player3'); // randomValue 0.5
            expect(sortedPlayers[2].id).toBe('player1'); // randomValue 0.8
        });

        // Alternative approach for testing random value generation
        it('should use Math.random when randomValue is not provided', () => {
            fixture.detectChanges();

            // Create players with same speed but no randomValues
            const testPlayers: Player[] = [
                { ...mockPlayers[0], id: 'player1', attributes: { ...mockPlayers[0].attributes, speed: 5 } },
                { ...mockPlayers[0], id: 'player2', attributes: { ...mockPlayers[0].attributes, speed: 5 } },
            ];

            // Just spy on Math.random to verify it's called
            const randomSpy = spyOn(Math, 'random').and.returnValue(RANDOM_VALUE);

            component.orderPlayerList(testPlayers);

            // Verify Math.random was called when randomValue is missing
            expect(randomSpy).toHaveBeenCalled();
            // We should have 2 calls to Math.random (one for each player)
            expect(randomSpy.calls.count()).toBe(2);
        });

        it('should not modify the original array', () => {
            fixture.detectChanges();

            const originalArray = [...mockPlayers];
            const originalIds = originalArray.map((p) => p.id);

            component.orderPlayerList(originalArray);

            // Check that the original array wasn't modified
            expect(originalArray.map((p) => p.id)).toEqual(originalIds);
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
