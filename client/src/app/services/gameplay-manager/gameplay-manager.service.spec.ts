/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TileClickEvent } from '@app/interfaces/tile-click-event';
import { BoardService } from '@app/services/board/board.service';
import { ErrorPopupService } from '@app/services/error-popup/error-popup.service';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { ClickType, GameMode, MouseButton } from '@common/constants';
import { Coords, GameStartResponse, Log, turnData, UpdateTileTypeResponse, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { BehaviorSubject } from 'rxjs';
import { GameplayManagerService } from './gameplay-manager.service';

describe('GameplayManagerService', () => {
    let service: GameplayManagerService;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;
    let boardServiceSpy: jasmine.SpyObj<BoardService>;
    let errorServiceSpy: jasmine.SpyObj<ErrorPopupService>;
    let helperServiceSpy: jasmine.SpyObj<GameplayHelperService>;
    let routerSpy: jasmine.SpyObj<Router>;
    const mockSocketCallbacks: Record<string, any> = {};

    beforeEach(() => {
        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['on', 'emit']);
        boardServiceSpy = jasmine.createSpyObj('BoardService', [
            'updateTileType',
            'moveAvatar',
            'updateIsPath',
            'updateIsHighlighted',
            'updateIsAction',
            'loadBoard',
            'updateAvatar',
        ]);
        errorServiceSpy = jasmine.createSpyObj('ErrorPopupService', ['showError']);
        helperServiceSpy = jasmine.createSpyObj('GameplayHelperService', ['getValidMovesArray', 'toString', 'isEqual']);
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        socketServiceSpy.on.and.callFake((event: string, callback: any) => {
            mockSocketCallbacks[event] = callback;
            return socketServiceSpy;
        });

        helperServiceSpy.getValidMovesArray.and.callFake((moves: Record<string, ValidMove>) => {
            return Object.values(moves).map((move) => move.coords);
        });

        helperServiceSpy.toString.and.callFake((coords: Coords) => {
            return `${coords.x}-${coords.y}`;
        });

        helperServiceSpy.isEqual.and.callFake((a: Coords, b: Coords) => {
            return a.x === b.x && a.y === b.y;
        });

        TestBed.configureTestingModule({
            providers: [
                GameplayManagerService,
                { provide: SocketClientService, useValue: socketServiceSpy },
                { provide: BoardService, useValue: boardServiceSpy },
                { provide: ErrorPopupService, useValue: errorServiceSpy },
                { provide: GameplayHelperService, useValue: helperServiceSpy },
                { provide: Router, useValue: routerSpy },
            ],
        });

        service = TestBed.inject(GameplayManagerService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.updateTileType, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.movePlayer, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.sendTurnData, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.startGame, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.endTurn, jasmine.any(Function));
        expect(socketServiceSpy.on).toHaveBeenCalledWith(SocketEvent.kickedFromGame, jasmine.any(Function));
    });

    it('should handle startGame', () => {
        service.startGame();
        expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.startGame);
    });

    it('should return action mode observable', () => {
        const result = service.getActionModeObservable();
        expect(result).toBeTruthy();
    });

    it('should update action mode when it is player turn', () => {
        const updateMoveActionSpy = spyOn<any>(service, 'updateMoveAction');
        const newTurnData: turnData = { moves: {} };
        mockSocketCallbacks[SocketEvent.sendTurnData](newTurnData);
        service.updateActionMode();
        expect(updateMoveActionSpy).toHaveBeenCalled();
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
            spyOn<any>(service, 'moveSequence');
            const moveData = { avatar: 1, moves: [{ x: 1, y: 1 }] };
            mockSocketCallbacks[SocketEvent.movePlayer](moveData);
            expect((service as any).moveSequence).toHaveBeenCalledWith(moveData);
        });

        it('should handle sendTurnData event', () => {
            const newTurnData: turnData = {
                moves: {
                    coord1: { coords: { x: 1, y: 2 }, cost: 1 },
                },
            };

            spyOn<any>(service, 'updateValidMoves');
            mockSocketCallbacks[SocketEvent.sendTurnData](newTurnData);

            expect((service as any).turnData).toEqual(newTurnData);
            expect((service as any).isTurn).toBeTrue();
            expect((service as any).updateValidMoves).toHaveBeenCalledWith(newTurnData.moves);
        });

        it('should handle endTurn event', () => {
            spyOn<any>(service, 'updateValidActions');
            spyOn<any>(service, 'removeValidMoves');

            mockSocketCallbacks[SocketEvent.endTurn]();

            expect((service as any).isTurn).toBeFalse();
            expect((service as any).updateValidActions).toHaveBeenCalledWith(false);
            expect((service as any).removeValidMoves).toHaveBeenCalled();
            expect((service as any).validMovesArray).toEqual([]);
            expect((service as any).turnData).toEqual({});
        });

        it('should handle kickedFromGame event', () => {
            jasmine.clock().install();
            const TICK_DELAY = 5000;
            spyOn<any>(service, 'endTurn');
            // spyOn<any>(service, 'updateValidActions');
            // spyOn<any>(service, 'removeValidMoves');

            mockSocketCallbacks[SocketEvent.kickedFromGame]();

            const expectedLog: Log = {
                title: "Vous serez redirigé à la page d'acceuil,",
                errors: ['il ne reste pas assez de joueurs pour continuer la partie'],
            };
            expect(errorServiceSpy.showError).toHaveBeenCalledWith(expectedLog);
            expect((service as any).endTurn).toHaveBeenCalled();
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
            };

            mockSocketCallbacks[SocketEvent.startGame](gameStartData);

            expect(boardServiceSpy.loadBoard).toHaveBeenCalledWith(gameStartData.board, gameStartData.boardSize, gameStartData.gameMode);
            expect(boardServiceSpy.updateAvatar).toHaveBeenCalledWith({ x: 0, y: 0 }, 1);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/game']);
            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.playerJoined);
        });
    });

    describe('Tile interactions', () => {
        let mockValidMoves: Record<string, ValidMove>;
        let mockTurnData: turnData;

        beforeEach(() => {
            mockValidMoves = {
                coord1: { coords: { x: 1, y: 1 }, cost: 1 },
                coord2: { coords: { x: 1, y: 2 }, cost: 1, previous: { x: 1, y: 1 } },
            };

            mockTurnData = {
                moves: mockValidMoves,
                actions: [{ x: 2, y: 2 }],
            };

            // Set up initial state
            mockSocketCallbacks[SocketEvent.sendTurnData](mockTurnData);

            // Reset spies
            boardServiceSpy.updateIsHighlighted.calls.reset();
            boardServiceSpy.updateIsAction.calls.reset();
            socketServiceSpy.emit.calls.reset();
        });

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
                expect((service as any).handleMouseLeave).toHaveBeenCalledWith(clickEvent);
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

            it('should not handle non-left clicks', () => {
                spyOn<any>(service, 'handleLeftClick');
                const clickEvent: TileClickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.DOWN,
                    button: MouseButton.RIGHT,
                };

                (service as any).handleMouseDown(clickEvent);
                expect((service as any).handleLeftClick).not.toHaveBeenCalled();
            });
        });

        describe('handleLeftClick', () => {
            const clickEvent: TileClickEvent = {
                coords: { x: 1, y: 1 },
                type: ClickType.DOWN,
                button: MouseButton.LEFT,
            };

            it('should not do anything if not player turn and not moving', () => {
                spyOn<any>(service, 'requestAction');
                spyOn<any>(service, 'requestMove');
                (service as any).isTurn = false;
                (service as any).isMoving = false;

                (service as any).handleLeftClick(clickEvent);

                expect((service as any).requestAction).not.toHaveBeenCalled();
                expect((service as any).requestMove).not.toHaveBeenCalled();
            });

            it('should request action when in action mode', () => {
                spyOn<any>(service, 'requestAction');
                (service as any).isActionMode = new BehaviorSubject<boolean>(true);

                (service as any).handleLeftClick(clickEvent);
                expect((service as any).requestAction).toHaveBeenCalledWith(clickEvent.coords);
            });

            it('should request move when not in action mode', () => {
                spyOn<any>(service, 'requestMove');
                (service as any).isActionMode = new BehaviorSubject<boolean>(false);

                (service as any).handleLeftClick(clickEvent);
                expect((service as any).requestMove).toHaveBeenCalledWith(clickEvent.coords);
            });
        });

        describe('handleMouseEnter', () => {
            let clickEvent: TileClickEvent;
            beforeEach(() => {
                clickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.ENTER,
                    button: MouseButton.LEFT,
                };
            });

            it('should update path when hovering over valid move in move mode', () => {
                spyOn<any>(service, 'updatePath');
                (service as any).isActionMode = new BehaviorSubject<boolean>(false);
                (service as any).validMovesArray = [{ x: 1, y: 1 }];

                (service as any).handleMouseEnter(clickEvent);
                expect((service as any).updatePath).toHaveBeenCalledWith(clickEvent.coords, true);
            });

            it('should not update path when in action mode', () => {
                spyOn<any>(service, 'updatePath');
                (service as any).isActionMode = new BehaviorSubject<boolean>(true);

                (service as any).handleMouseEnter(clickEvent);
                expect((service as any).updatePath).not.toHaveBeenCalled();
            });

            it('should not update path for invalid move coordinates', () => {
                spyOn<any>(service, 'updatePath');

                clickEvent.coords = { x: 5, y: 5 };

                (service as any).handleMouseEnter(clickEvent);
                expect((service as any).updatePath).not.toHaveBeenCalled();
            });
        });

        describe('handleMouseLeave', () => {
            let clickEvent: TileClickEvent;
            beforeEach(() => {
                clickEvent = {
                    coords: { x: 1, y: 1 },
                    type: ClickType.ENTER,
                    button: MouseButton.LEFT,
                };
            });

            it('should update path when leaving valid move tile', () => {
                spyOn<any>(service, 'updatePath');
                (service as any).handleMouseLeave(clickEvent);
                expect((service as any).updatePath).toHaveBeenCalledWith(clickEvent.coords, false);
            });

            it('should not update path for invalid move coordinates', () => {
                spyOn<any>(service, 'updatePath');

                clickEvent.coords = { x: 5, y: 5 };

                (service as any).handleMouseLeave(clickEvent);
                expect((service as any).updatePath).not.toHaveBeenCalled();
            });
        });

        describe('requestAction', () => {
            it('should emit action request for valid action coordinates', () => {
                const actionCoords = { x: 2, y: 2 };

                (service as any).requestAction(actionCoords);

                expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.requestAction, actionCoords);
                expect(boardServiceSpy.updateIsAction).toHaveBeenCalledWith(actionCoords, false);
            });

            it('should not emit action request for invalid action coordinates', () => {
                const invalidCoords = { x: 5, y: 5 };

                (service as any).requestAction(invalidCoords);

                expect(socketServiceSpy.emit).not.toHaveBeenCalled();
            });

            it('should not emit when turnData actions is undefined', () => {
                (service as any).turnData = { moves: {} };

                const actionCoords = { x: 2, y: 2 };
                (service as any).requestAction(actionCoords);

                expect(socketServiceSpy.emit).not.toHaveBeenCalled();
            });
        });

        describe('requestMove', () => {
            it('should emit move request for valid move coordinates', () => {
                const moveCoords = { x: 1, y: 1 };

                socketServiceSpy.emit.and.callFake((event, coords, callback) => {
                    if (event === SocketEvent.movePlayer && callback) {
                        callback(true);
                    }
                    return undefined;
                });

                spyOn<any>(service, 'removeValidMoves');

                (service as any).requestMove(moveCoords);

                expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.movePlayer, moveCoords, jasmine.any(Function));
                expect((service as any).removeValidMoves).toHaveBeenCalled();
                expect((service as any).validMovesArray).toEqual([]);
            });
        });

        describe('moveSequence', () => {
            it('should update player positions for each move in sequence', (done) => {
                jasmine.clock().install();
                const AVATAR_NUMBER = 1;
                const avatarMoves = {
                    avatar: AVATAR_NUMBER,
                    moves: [
                        { x: 1, y: 1 },
                        { x: 2, y: 2 },
                    ],
                };
                const TICK_DELAY = 150;
                // we have to disable naming conventions as our avatars are identified by numbers
                // eslint-disable-next-line @typescript-eslint/naming-convention
                (service as any).playerCoords = { 1: { x: 0, y: 0 } };

                (service as any).moveSequence(avatarMoves);

                expect((service as any).isMoving).toBeTrue();

                jasmine.clock().tick(TICK_DELAY);
                expect(boardServiceSpy.moveAvatar).toHaveBeenCalledWith({ x: 0, y: 0 }, { x: 1, y: 1 });
                expect((service as any).playerCoords[1]).toEqual({ x: 1, y: 1 });
                expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 1 }, false);

                jasmine.clock().tick(TICK_DELAY);
                expect(boardServiceSpy.moveAvatar).toHaveBeenCalledWith({ x: 1, y: 1 }, { x: 2, y: 2 });
                expect((service as any).playerCoords[1]).toEqual({ x: 2, y: 2 });
                expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 2, y: 2 }, false);

                expect((service as any).isMoving).toBeFalse();

                jasmine.clock().uninstall();
                done();
            });

            it('should handle empty or undefined moves', () => {
                (service as any).moveSequence();
                expect((service as any).isMoving).toBeTrue();
            });
        });

        describe('removeValidMoves', () => {
            it('should remove highlighting from valid moves and paths', () => {
                (service as any).validMovesArray = [
                    { x: 1, y: 1 },
                    { x: 1, y: 2 },
                ];
                (service as any).currentPath = [
                    { x: 1, y: 1 },
                    { x: 1, y: 2 },
                ];

                (service as any).removeValidMoves();

                expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 1, y: 1 }, false);
                expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 1, y: 2 }, false);
                expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 1 }, false);
                expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 2 }, false);
                expect((service as any).currentPath).toEqual([]);
            });
        });

        describe('updateValidMoves', () => {
            it('should highlight all valid move coordinates', () => {
                const validMoves: Record<string, ValidMove> = {
                    coord1: { coords: { x: 1, y: 1 }, cost: 1 },
                    coord2: { coords: { x: 2, y: 2 }, cost: 1 },
                };

                (service as any).updateValidMoves(validMoves);

                expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 1, y: 1 }, true);
                expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 2, y: 2 }, true);
                expect((service as any).validMovesArray).toEqual([
                    { x: 1, y: 1 },
                    { x: 2, y: 2 },
                ]);
            });
        });

        describe('updateValidActions', () => {
            it('should update action status for all valid action coordinates', () => {
                (service as any).turnData = {
                    actions: [
                        { x: 1, y: 1 },
                        { x: 2, y: 2 },
                    ],
                };

                (service as any).updateValidActions(true);

                expect(boardServiceSpy.updateIsAction).toHaveBeenCalledWith({ x: 1, y: 1 }, true);
                expect(boardServiceSpy.updateIsAction).toHaveBeenCalledWith({ x: 2, y: 2 }, true);
            });

            it('should not update when turnData actions is undefined', () => {
                (service as any).turnData = { moves: {} };

                (service as any).updateValidActions(true);

                expect(boardServiceSpy.updateIsAction).not.toHaveBeenCalled();
            });
        });

        describe('updatePath', () => {
            it('should update path visualization for a valid destination', () => {
                const validMoves: Record<string, ValidMove> = {
                    coord1: { coords: { x: 1, y: 1 }, cost: 1 },
                    coord2: { coords: { x: 1, y: 2 }, cost: 2, previous: { x: 1, y: 1 } },
                };

                (service as any).turnData = { moves: validMoves };

                spyOn<any>(service, 'reconstructPath').and.returnValue([
                    { x: 1, y: 1 },
                    { x: 1, y: 2 },
                ]);

                (service as any).updatePath({ x: 1, y: 2 }, true);

                expect((service as any).reconstructPath).toHaveBeenCalledWith({ x: 1, y: 2 }, validMoves);
                expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 1 }, true);
                expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 2 }, true);
            });

            it('should not update path when turnData moves is undefined', () => {
                (service as any).turnData = { actions: [] };

                spyOn<any>(service, 'reconstructPath');

                (service as any).updatePath({ x: 1, y: 2 }, true);

                expect((service as any).reconstructPath).not.toHaveBeenCalled();
                expect(boardServiceSpy.updateIsPath).not.toHaveBeenCalled();
            });
        });

        describe('reconstructPath', () => {
            it('should create a path from end to start using previous pointers', () => {
                const validMoves: Record<string, ValidMove> = {
                    // on a beoin d'utiliser des noms non-conform car c'est le format utilisé dans l'implémentation
                    // eslint-disable-next-line @typescript-eslint/naming-convention
                    '1-1': { coords: { x: 1, y: 1 }, cost: 1 },
                    // eslint-disable-next-line @typescript-eslint/naming-convention
                    '1-2': { coords: { x: 1, y: 2 }, cost: 2, previous: { x: 1, y: 1 } },
                    // eslint-disable-next-line @typescript-eslint/naming-convention
                    '1-3': { coords: { x: 1, y: 3 }, cost: 3, previous: { x: 1, y: 2 } },
                };

                const path = (service as any).reconstructPath({ x: 1, y: 3 }, validMoves);

                expect(path).toEqual([
                    { x: 1, y: 3 },
                    { x: 1, y: 2 },
                    { x: 1, y: 1 },
                ]);
                expect((service as any).currentPath).toEqual(path);
            });

            it('should handle path with only one coordinate', () => {
                const validMoves: Record<string, ValidMove> = {
                    // eslint-disable-next-line @typescript-eslint/naming-convention
                    '1-1': { coords: { x: 1, y: 1 }, cost: 1 },
                };
                const path = (service as any).reconstructPath({ x: 1, y: 1 }, validMoves);

                expect(path).toEqual([{ x: 1, y: 1 }]);
                expect((service as any).currentPath).toEqual(path);
            });
        });

        describe('updateMoveAction', () => {
            it('should update valid moves when switching to move mode', () => {
                spyOn<any>(service, 'updateValidActions');
                spyOn<any>(service, 'updateValidMoves');

                (service as any).isActionMode = new BehaviorSubject<boolean>(false);
                (service as any).turnData = {
                    moves: { coord1: { coords: { x: 1, y: 1 }, cost: 1 } },
                };

                (service as any).updateMoveAction();

                expect((service as any).updateValidActions).toHaveBeenCalledWith(false);
                expect((service as any).updateValidMoves).toHaveBeenCalledWith((service as any).turnData.moves);
            });

            it('should update valid actions when switching to action mode', () => {
                spyOn<any>(service, 'updateValidActions');
                spyOn<any>(service, 'removeValidMoves');

                (service as any).isActionMode = new BehaviorSubject<boolean>(true);
                (service as any).turnData = {
                    moves: { coord1: { coords: { x: 1, y: 1 }, cost: 1 } },
                    actions: [{ x: 2, y: 2 }],
                };

                (service as any).updateMoveAction();

                expect((service as any).removeValidMoves).toHaveBeenCalled();
                expect((service as any).updateValidActions).toHaveBeenCalledWith(true);
            });

            it('should not update in move mode if no valid moves exist', () => {
                spyOn<any>(service, 'updateValidActions');
                spyOn<any>(service, 'updateValidMoves');

                (service as any).isActionMode = new BehaviorSubject<boolean>(false);
                (service as any).turnData = { actions: [{ x: 2, y: 2 }] }; // No moves

                (service as any).updateMoveAction();

                expect((service as any).updateValidActions).not.toHaveBeenCalled();
                expect((service as any).updateValidMoves).not.toHaveBeenCalled();
            });
        });
    });
});
