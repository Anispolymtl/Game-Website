/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { BoardService } from '@app/services/board/board.service';
import { GameActionsService } from '@app/services/game-actions/game-actions.service';
import { NotificationPopupService } from '@app/services/notification-popup/notification-popup.service';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ClickType, DiceOption, GameMode, ItemType, MouseButton, TileType } from '@common/constants';
import { GameStartResponse, Log, Player, PlayerLeftResponse, turnData, UpdateTileTypeResponse } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject } from 'rxjs';
import { GameplayManagerService } from './gameplay-manager.service';

describe('GameplayManagerService', () => {
    let service: GameplayManagerService;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;
    let boardServiceSpy: jasmine.SpyObj<BoardService>;
    let errorServiceSpy: jasmine.SpyObj<NotificationPopupService>;
    let gameActionsServiceSpy: jasmine.SpyObj<GameActionsService>;
    let playerServiceSpy: jasmine.SpyObj<PlayerService>;
    let routerSpy: jasmine.SpyObj<Router>;
    const mockSocketCallbacks: Record<string, any> = {};

    const mockPlayer: Player = {
        id: 'mockId',
        name: 'MockPlayer',
        score: 0,
        roomId: 'mockRoom',
        isOrganizer: false,
        isVirtual: false,
        isReady: false,
        isPlaying: false,
        isWinner: false,
        isActive: true,
        inventory: [] as ItemType[],
        attributes: {
            health: 4,
            attack: 4,
            defense: 4,
            speed: 4,
            maxHealth: 6,
            movement: 0,
            action: 0,
            evade: 2,
            d4: DiceOption.NONE,
            d6: DiceOption.NONE
        }
    };

    beforeEach(() => {
        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['on', 'off', 'emit']);
        boardServiceSpy = jasmine.createSpyObj('BoardService', [
            'updateTileType',
            'loadBoard',
            'removeAvatar',
            'updateTileItem',
            'getTileAvatar',
            'getTileItem',
            'getTileType',
            'updateIsPopup',
        ]);
        errorServiceSpy = jasmine.createSpyObj('NotificationPopupService', ['showError', 'showTurnNotification']);
        gameActionsServiceSpy = jasmine.createSpyObj('GameActionsService', [
            'processTurnData',
            'updateMoveAction',
            'endTurn',
            'requestAction',
            'requestMove',
            'renderPath',
            'removePath',
            'warpPlayer',
            'placeAvatars',
            'removeAvatarCoords',
            'moveSequence',
        ]);

        playerServiceSpy = jasmine.createSpyObj('PlayerService',
            ['setPlayerList', 'setCurrentPlayer'],
            {
                getPlayerList: [],
                getPlayer: mockPlayer,
                playerList$: new BehaviorSubject<Player[]>([]),
                currentPlayer$: new BehaviorSubject<Player>(mockPlayer),
                maxPlayers: 6
            }
        );

        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        socketServiceSpy.on.and.callFake((event: string, callback: any) => {
            mockSocketCallbacks[event] = callback;
            return socketServiceSpy;
        });

        TestBed.configureTestingModule({
            providers: [
                GameplayManagerService,
                { provide: SocketClientService, useValue: socketServiceSpy },
                { provide: BoardService, useValue: boardServiceSpy },
                { provide: NotificationPopupService, useValue: errorServiceSpy },
                { provide: GameActionsService, useValue: gameActionsServiceSpy },
                { provide: PlayerService, useValue: playerServiceSpy },
                { provide: Router, useValue: routerSpy },
            ],
        });

        service = TestBed.inject(GameplayManagerService);
        (service as any).isActionMode = new BehaviorSubject<boolean>(false);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.updateTileType, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.movePlayer, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.sendTurnData, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.startGame, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.endTurn, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.kickedFromGame, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.warpPlayer, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.nextTurn, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.updateDebugMode, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.playerLeft, jasmine.any(Function));
    });

    it('should handle startGame', () => {
        service.startGame();
        expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.startGame, false);
    });

    it('should return action mode observable', () => {
        const result = service.getActionModeObservable();
        expect(result).toBeTruthy();
    });

    it('should update action mode when it is player turn', () => {
        service.isTurn = true;
        service.updateActionMode();
        expect(gameActionsServiceSpy.updateMoveAction).toHaveBeenCalled();
    });

    it('should not update action mode when it is not player turn', () => {
        service.isTurn = false;
        service.updateActionMode();
        expect(gameActionsServiceSpy.updateMoveAction).not.toHaveBeenCalled();
    });

    it('should emit endTurn when calling endTurnRequest during player turn', () => {
        service.isTurn = true;
        service.endTurnRequest();
        expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.endTurn);
    });

    it('should not emit endTurn when calling endTurnRequest outside player turn', () => {
        service.isTurn = false;
        service.endTurnRequest();
        expect(socketServiceSpy.emit).not.toHaveBeenCalled();
    });

    it('should toggle debug mode when user is organizer', () => {
        // Modifier le mock pour que le joueur soit organisateur
        const organizerMockPlayer = {
            ...mockPlayer,
            isOrganizer: true
        };

        // Mettre à jour le mock du service
        Object.defineProperty(playerServiceSpy, 'getPlayer', {
            get: () => organizerMockPlayer
        });

        socketServiceSpy.emit.and.callFake((event, value) => {
            if (event === SocketEvent.updateDebugMode) {
                mockSocketCallbacks[SocketEvent.updateDebugMode](value);
            }
        });

        service.isDebug = false;
        service.enableDebug();
        expect(service.isDebug).toBeTrue();
        service.enableDebug();
    });

    describe('Socket event handlers', () => {
        it('should handle updateTileType event', () => {
            const updateData: UpdateTileTypeResponse = {
                coords: { x: 1, y: 2 },
                type: 1,
            };
            mockSocketCallbacks[SocketEvent.updateTileType](updateData);
            expect(boardServiceSpy.updateTileType).toHaveBeenCalledWith(updateData.coords, updateData.type);
        });

        it('should handle movePlayer event', () => {
            const moveData = { avatar: 1, moves: [{ x: 1, y: 1 }] };
            mockSocketCallbacks[SocketEvent.movePlayer](moveData);
            expect(gameActionsServiceSpy.moveSequence).toHaveBeenCalledWith(moveData);
        });

        it('should handle sendTurnData event', () => {
            const newTurnData: turnData = {
                moves: {
                    coord1: { coords: { x: 1, y: 2 }, cost: 1 },
                },
            };

            mockSocketCallbacks[SocketEvent.sendTurnData](newTurnData);

            expect(service.isTurn).toBeTrue();
            expect(gameActionsServiceSpy.processTurnData).toHaveBeenCalledWith(newTurnData);
        });

        it('should handle endTurn event', () => {
            mockSocketCallbacks[SocketEvent.endTurn]();

            expect(service.isTurn).toBeFalse();
            expect(gameActionsServiceSpy.endTurn).toHaveBeenCalled();
        });

        it('should handle kickedFromGame event', () => {
            jasmine.clock().install();
            const TICK_DELAY = 5000;
            const kickedLog: Log = {
                title: "Vous serez redirigé à la page d'acceuil,",
                errors: ['il ne reste pas assez de joueurs pour continuer la partie'],
            };

            mockSocketCallbacks[SocketEvent.kickedFromGame](kickedLog);

            expect(errorServiceSpy.showError).toHaveBeenCalledWith(kickedLog);
            expect(service.isDebug).toBeFalse();
            jasmine.clock().tick(TICK_DELAY);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);

            jasmine.clock().uninstall();
        });

        it('should handle startGame event', () => {
            const gameStartData: GameStartResponse = {
                board: [[{ type: 1, item: 0 }]],
                avatarPos: [[1, { x: 0, y: 0 }]],
                boardSize: 'SMALL',
                gameMode: GameMode.NORMAL,
                playerList: [],
                isDebug: false,
            };

            mockSocketCallbacks[SocketEvent.startGame](gameStartData);

            expect(service.isDebug).toBeFalse();
            expect(boardServiceSpy.loadBoard).toHaveBeenCalledWith(gameStartData.board, gameStartData.boardSize, gameStartData.gameMode);
            expect(playerServiceSpy.setPlayerList).toHaveBeenCalledWith(gameStartData.playerList);
            expect(gameActionsServiceSpy.placeAvatars).toHaveBeenCalledWith(gameStartData.avatarPos);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/game']);
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.playerJoined);
        });

        it('should handle warpPlayer event', () => {
            const avatarWarp = { avatar: 1, coords: { x: 10, y: 10 } };
            mockSocketCallbacks[SocketEvent.warpPlayer](avatarWarp);
            expect(gameActionsServiceSpy.warpPlayer).toHaveBeenCalledWith(avatarWarp);
        });

        it('should handle updateDebugMode event', () => {
            mockSocketCallbacks[SocketEvent.updateDebugMode](true);
            expect(service.isDebug).toBeTrue();
        });

        it('should handle nextTurn event', () => {
            const playerName = 'PlayerA';
            const mockPlayerList = [
                { name: 'PlayerA', isPlaying: false },
                { name: 'PlayerB', isPlaying: true },
            ];
            Object.defineProperty(playerServiceSpy, 'getPlayerList', { get: () => mockPlayerList });
            mockSocketCallbacks[SocketEvent.nextTurn](playerName);

            expect(service.currentPlayerName).toBe(playerName);
            expect(mockPlayerList[0].isPlaying).toBeTrue();
            expect(mockPlayerList[1].isPlaying).toBeFalse();
            expect(errorServiceSpy.showTurnNotification).toHaveBeenCalledWith(`C'est au tour de ${playerName}`);
        });

        it('should handle playerLeft event', () => {
            const leftResponse: PlayerLeftResponse = {
                playerCoords: {
                    current: { x: 5, y: 5 },
                    init: { x: 0, y: 0 },
                },
                avatar: 1,
                name: 'PlayerA',
            };
            const mockPlayerList = [
                { name: 'PlayerA', isActive: true },
                { name: 'PlayerB', isActive: true },
            ] as Partial<Player[]> as Player[];
            Object.defineProperty(playerServiceSpy, 'getPlayerList', { get: () => mockPlayerList });

            mockSocketCallbacks[SocketEvent.playerLeft](leftResponse);

            expect(boardServiceSpy.removeAvatar).toHaveBeenCalledWith(leftResponse.playerCoords.current);
            expect(boardServiceSpy.updateTileItem).toHaveBeenCalledWith(leftResponse.playerCoords.init, ItemType.NONE);
            expect(gameActionsServiceSpy.removeAvatarCoords).toHaveBeenCalledWith(leftResponse.avatar);
            expect(mockPlayerList[0].isActive).toBeFalse();
            expect(playerServiceSpy.setPlayerList).toHaveBeenCalledWith(mockPlayerList);
        });
    });

    describe('Tile interactions', () => {
        describe('handleTileAction', () => {
            it('should handle mouse down events', () => {
                spyOn<any>(service, 'handleMouseDown');
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.DOWN,
                    button: MouseButton.LEFT,
                };

                service.handleTileAction(clickEvent);
                expect((service as any).handleMouseDown).toHaveBeenCalledWith(clickEvent);
            });

            it('should handle mouse enter events', () => {
                spyOn<any>(service, 'handleMouseEnter');
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.ENTER,
                    button: MouseButton.LEFT,
                };

                service.handleTileAction(clickEvent);
                expect((service as any).handleMouseEnter).toHaveBeenCalledWith(clickEvent);
            });

            it('should handle mouse leave events', () => {
                spyOn<any>(service, 'handleMouseLeave');
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.LEAVE,
                    button: MouseButton.LEFT,
                };

                service.handleTileAction(clickEvent);
                expect((service as any).handleMouseLeave).toHaveBeenCalled();
            });
        });

        describe('handleMouseDown', () => {
            it('should handle left click', () => {
                spyOn<any>(service, 'handleLeftClick');
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.DOWN,
                    button: MouseButton.LEFT,
                };

                (service as any).handleMouseDown(clickEvent);
                expect((service as any).handleLeftClick).toHaveBeenCalledWith(clickEvent);
            });

            it('should handle right click', () => {
                spyOn<any>(service, 'handleRightClick');
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.DOWN,
                    button: MouseButton.RIGHT,
                };

                (service as any).handleMouseDown(clickEvent);
                expect((service as any).handleRightClick).toHaveBeenCalledWith(clickEvent);
            });

            it('should handle right click in debug mode', () => {
                spyOn<any>(service, 'warpRequest');
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.DOWN,
                    button: MouseButton.RIGHT,
                };
                service.isDebug = true;
                (service as any).handleRightClick(clickEvent);
                expect(service['warpRequest']).toHaveBeenCalledWith(clickEvent.coords);
            });

            it('should handle right click out of debug mode', () => {
                spyOn<any>(service, 'handlePopup');
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.DOWN,
                    button: MouseButton.RIGHT,
                };
                service.isDebug = false;
                (service as any).handleRightClick(clickEvent);
                expect(service['handlePopup']).toHaveBeenCalledWith(clickEvent);
            });
        });

        it('should handle avatar popup when avatar is present', () => {
            const clickEvent: TileClickEvent = {
                coords: { x: 1, y: 1 },
                type: ClickType.DOWN,
                button: MouseButton.RIGHT,
            };
            const AVATAR_NUMBER = 1;

            boardServiceSpy.getTileAvatar.and.returnValue(AVATAR_NUMBER);

            spyOn<any>(service, 'updateAvatarPopup');

            service['handlePopup'](clickEvent);

            expect(boardServiceSpy.getTileAvatar).toHaveBeenCalledWith(clickEvent.coords);
            expect(service['updateAvatarPopup']).toHaveBeenCalledWith(AVATAR_NUMBER);
            expect(boardServiceSpy.updateIsPopup).toHaveBeenCalledWith(clickEvent.coords, true);
        });

        it('should handle avatar popup when avatar is not present but item is', () => {
            const clickEvent: TileClickEvent = {
                coords: { x: 1, y: 1 },
                type: ClickType.DOWN,
                button: MouseButton.RIGHT,
            };

            boardServiceSpy.getTileAvatar.and.returnValue(undefined);
            boardServiceSpy.getTileItem.and.returnValue(ItemType.ATTR1);

            spyOn<any>(service, 'updateAvatarPopup');
            spyOn<any>(service, 'updateItemPopup');

            service['handlePopup'](clickEvent);

            expect(service['updateAvatarPopup']).not.toHaveBeenCalled();
            expect(service['updateItemPopup']).toHaveBeenCalledWith(ItemType.ATTR1);

            expect(boardServiceSpy.updateIsPopup).toHaveBeenCalledWith(clickEvent.coords, true);
        });

        it('should handle avatar popup when avatar and item are not present', () => {
            const clickEvent: TileClickEvent = {
                coords: { x: 1, y: 1 },
                type: ClickType.DOWN,
                button: MouseButton.RIGHT,
            };

            boardServiceSpy.getTileAvatar.and.returnValue(undefined);
            boardServiceSpy.getTileItem.and.returnValue(ItemType.NONE);
            boardServiceSpy.getTileType.and.returnValue(TileType.BASE);

            spyOn<any>(service, 'updateTilePopup');
            spyOn<any>(service, 'updateItemPopup');
            spyOn<any>(service, 'updateAvatarPopup');

            service['handlePopup'](clickEvent);

            expect(boardServiceSpy.getTileAvatar).toHaveBeenCalledWith(clickEvent.coords);
            expect(service['updateAvatarPopup']).not.toHaveBeenCalled();
            expect(service['updateItemPopup']).not.toHaveBeenCalled();
            expect(service['updateTilePopup']).toHaveBeenCalledWith(TileType.BASE);

            expect(boardServiceSpy.updateIsPopup).toHaveBeenCalledWith(clickEvent.coords, true);
        });

        it('should update Item popup correctly', () => {
            spyOn<any>(service['popupService'], 'setPopup');
            service['updateItemPopup'](ItemType.START);

            expect(service['popupService']['setPopup']).toHaveBeenCalled();
        });

        it('should update Tile popup correctly', () => {
            spyOn<any>(service['popupService'], 'setPopup');
            service['updateTilePopup'](TileType.BASE);

            expect(service['popupService']['setPopup']).toHaveBeenCalled();
        });

        describe('warpRequest', () => {
            it('should emit warpPlayer event when in debug mode and not moving', () => {
                const coords = { x: 10, y: 10 };
                service.isDebug = true;
                gameActionsServiceSpy.isMoving = false;

                (service as any).warpRequest(coords);

                expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.warpPlayer, coords);
            });

            it('should not emit warpPlayer event when not in debug mode', () => {
                const coords = { x: 10, y: 10 };
                service.isDebug = false;
                gameActionsServiceSpy.isMoving = false;

                (service as any).warpRequest(coords);

                expect(socketServiceSpy.emit).not.toHaveBeenCalled();
            });

            it('should not emit warpPlayer event when player is moving', () => {
                const coords = { x: 10, y: 10 };
                service.isDebug = true;
                gameActionsServiceSpy.isMoving = true;

                (service as any).warpRequest(coords);

                expect(socketServiceSpy.emit).not.toHaveBeenCalled();
            });
        });

        describe('handleLeftClick', () => {
            const clickEvent: TileClickEvent = {
                coords: { x: 1, y: 1 },
                type: ClickType.DOWN,
                button: MouseButton.LEFT,
            };

            it('should not do anything if not player turn and not moving', () => {
                service.isTurn = false;
                gameActionsServiceSpy.isMoving = false;

                (service as any).handleLeftClick(clickEvent);

                expect(gameActionsServiceSpy.requestAction).not.toHaveBeenCalled();
                expect(gameActionsServiceSpy.requestMove).not.toHaveBeenCalled();
            });

            it('should request action when in action mode', () => {
                (service as any).isActionMode = new BehaviorSubject<boolean>(true);
                service.isTurn = true;

                (service as any).handleLeftClick(clickEvent);
                expect(gameActionsServiceSpy.requestAction).toHaveBeenCalledWith(clickEvent.coords);
            });

            it('should request move when not in action mode', () => {
                (service as any).isActionMode = new BehaviorSubject<boolean>(false);
                service.isTurn = true;

                (service as any).handleLeftClick(clickEvent);
                expect(gameActionsServiceSpy.requestMove).toHaveBeenCalledWith(clickEvent.coords);
            });
        });

        describe('handleMouseEnter', () => {
            it('should call renderPath when not in action mode', () => {
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.ENTER,
                    button: MouseButton.LEFT,
                };
                (service as any).isActionMode = new BehaviorSubject<boolean>(false);

                (service as any).handleMouseEnter(clickEvent);
                expect(gameActionsServiceSpy.renderPath).toHaveBeenCalledWith(clickEvent.coords);
            });

            it('should not call renderPath when in action mode', () => {
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.ENTER,
                    button: MouseButton.LEFT,
                };
                (service as any).isActionMode = new BehaviorSubject<boolean>(true);

                (service as any).handleMouseEnter(clickEvent);
                expect(gameActionsServiceSpy.renderPath).not.toHaveBeenCalled();
            });
        });

        describe('handleMouseLeave', () => {
            it('should call removePath', () => {
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.LEAVE,
                    button: MouseButton.LEFT,
                };
                (service as any).handleMouseLeave(clickEvent);
                expect(gameActionsServiceSpy.removePath).toHaveBeenCalled();
            });
        });
    });

    it('should handle leaveGame', () => {
        service.leaveGame();
        expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.leaveRoom);
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
    });
});
