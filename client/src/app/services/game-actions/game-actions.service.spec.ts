/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { TestBed } from '@angular/core/testing';
import { BoardService } from '@app/services/board/board.service';
import { GameplayHelperService } from '@app/services/gameplay-helper/gameplay-helper.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { AvatarMoves, AvatarWarp, Coords, TurnData, ValidMove } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { GameActionsService } from './game-actions.service';

describe('GameActionsService', () => {
    let service: GameActionsService;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;
    let boardServiceSpy: jasmine.SpyObj<BoardService>;
    let helperServiceSpy: jasmine.SpyObj<GameplayHelperService>;

    beforeEach(() => {
        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['on', 'off', 'emit']);
        boardServiceSpy = jasmine.createSpyObj('BoardService', [
            'moveAvatar',
            'updateIsPath',
            'updateIsHighlighted',
            'updateIsAction',
            'updateAvatar',
        ]);
        helperServiceSpy = jasmine.createSpyObj('GameplayHelperService', ['getValidMovesArray', 'toString', 'isEqual']);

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
                GameActionsService,
                { provide: SocketClientService, useValue: socketServiceSpy },
                { provide: BoardService, useValue: boardServiceSpy },
                { provide: GameplayHelperService, useValue: helperServiceSpy },
            ],
        });

        service = TestBed.inject(GameActionsService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('processTurnData', () => {
        it('should set TurnData and update valid moves', () => {
            const newTurnData: TurnData = {
                moves: {
                    coord1: { coords: { x: 1, y: 1 }, cost: 1 },
                },
            };
            spyOn<any>(service, 'updateValidMoves');

            service.processTurnData(newTurnData);

            expect((service as any)._turnData).toEqual(newTurnData);
            expect((service as any).updateValidMoves).toHaveBeenCalledWith(newTurnData.moves);
        });

        it('should not call updateValidMoves when moves is undefined', () => {
            const newTurnData = { actions: [{ x: 2, y: 2 }] };
            spyOn<any>(service, 'updateValidMoves');

            service.processTurnData(newTurnData);

            expect((service as any).updateValidMoves).not.toHaveBeenCalled();
        });
    });

    describe('updateMoveAction', () => {
        it('should update valid moves when switching to move mode', () => {
            spyOn<any>(service, 'updateValidActions');
            spyOn<any>(service, 'updateValidMoves');

            (service as any)._turnData = {
                moves: { coord1: { coords: { x: 1, y: 1 }, cost: 1 } },
            };

            service.updateMoveAction(false);

            expect((service as any).updateValidActions).toHaveBeenCalledWith(false);
            expect((service as any).updateValidMoves).toHaveBeenCalledWith((service as any)._turnData.moves);
        });

        it('should update valid actions when switching to action mode', () => {
            spyOn<any>(service, 'updateValidActions');
            spyOn<any>(service, 'removeValidMoves');

            (service as any)._turnData = {
                moves: { coord1: { coords: { x: 1, y: 1 }, cost: 1 } },
                actions: [{ x: 2, y: 2 }],
            };

            service.updateMoveAction(true);

            expect((service as any).removeValidMoves).toHaveBeenCalled();
            expect((service as any).updateValidActions).toHaveBeenCalledWith(true);
        });

        it('should not update in move mode if no valid moves exist', () => {
            spyOn<any>(service, 'updateValidActions');
            spyOn<any>(service, 'updateValidMoves');

            (service as any)._turnData = { actions: [{ x: 2, y: 2 }] };

            service.updateMoveAction(false);

            expect((service as any).updateValidActions).not.toHaveBeenCalled();
            expect((service as any).updateValidMoves).not.toHaveBeenCalled();
        });
    });

    describe('endTurn', () => {
        it('should reset turn state', () => {
            spyOn<any>(service, 'updateValidActions');
            spyOn<any>(service, 'removeValidMoves');

            service.endTurn();

            expect((service as any).updateValidActions).toHaveBeenCalledWith(false);
            expect((service as any).removeValidMoves).toHaveBeenCalled();
            expect((service as any)._validMovesArray).toEqual([]);
            expect((service as any)._turnData).toEqual({});
        });
    });

    describe('requestAction', () => {
        it('should emit action request for valid action coordinates', () => {
            (service as any)._turnData = {
                actions: [{ x: 2, y: 2 }],
            };
            const actionCoords = { x: 2, y: 2 };
            spyOn<any>(service, 'updateValidActions');

            service.requestAction(actionCoords);

            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.RequestAction, actionCoords);
            expect((service as any).updateValidActions).toHaveBeenCalledWith(false);
        });

        it('should not emit action request for invalid action coordinates', () => {
            (service as any)._turnData = {
                actions: [{ x: 2, y: 2 }],
            };
            const invalidCoords = { x: 5, y: 5 };

            service.requestAction(invalidCoords);

            expect(socketServiceSpy.emit).not.toHaveBeenCalled();
        });

        it('should not emit when _turnData actions is undefined', () => {
            (service as any)._turnData = { moves: {} };

            const actionCoords = { x: 2, y: 2 };
            service.requestAction(actionCoords);

            expect(socketServiceSpy.emit).not.toHaveBeenCalled();
        });
    });

    describe('requestMove', () => {
        it('should emit move request for valid move coordinates', () => {
            const moveCoords = { x: 1, y: 1 };
            (service as any)._validMovesArray = [moveCoords];

            socketServiceSpy.emit.and.callFake((event, coords, callback) => {
                if (event === SocketEvent.MovePlayer && callback) {
                    callback(true);
                }
                return undefined;
            });

            spyOn<any>(service, 'removeValidMoves');

            service.requestMove(moveCoords);

            expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.MovePlayer, moveCoords, jasmine.any(Function));
            expect((service as any).removeValidMoves).toHaveBeenCalled();
            expect((service as any)._validMovesArray).toEqual([]);
        });

        it('should not emit move request for invalid move coordinates', () => {
            const validMove = { x: 1, y: 1 };
            const invalidMove = { x: 5, y: 5 };
            (service as any)._validMovesArray = [validMove];

            service.requestMove(invalidMove);

            expect(socketServiceSpy.emit).not.toHaveBeenCalled();
        });
    });

    describe('moveSequence', () => {
        it('should update player positions for each move in sequence', () => {
            jasmine.clock().install();
            const AVATAR_NUMBER = 1;
            const avatarMoves: AvatarMoves = {
                avatar: AVATAR_NUMBER,
                moves: [
                    { x: 1, y: 1 },
                    { x: 2, y: 2 },
                ],
            };
            const TICK_DELAY = 150;
            // eslint-disable-next-line @typescript-eslint/naming-convention
            (service as any)._avatarCoords = { 1: { x: 0, y: 0 } };

            spyOn<any>(service, 'isMoving').and.callThrough();

            service.moveSequence(avatarMoves);

            expect(service.isMoving).toBeTrue();

            jasmine.clock().tick(TICK_DELAY);
            expect(boardServiceSpy.moveAvatar).toHaveBeenCalledWith({ x: 0, y: 0 }, { x: 1, y: 1 }, AVATAR_NUMBER);
            expect((service as any)._avatarCoords[1]).toEqual({ x: 1, y: 1 });
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 1 }, false);

            jasmine.clock().tick(TICK_DELAY);
            expect(boardServiceSpy.moveAvatar).toHaveBeenCalledWith({ x: 1, y: 1 }, { x: 2, y: 2 }, AVATAR_NUMBER);
            expect((service as any)._avatarCoords[1]).toEqual({ x: 2, y: 2 });
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 2, y: 2 }, false);

            jasmine.clock().uninstall();
        });

        it('should set isMoving to true even without moves', () => {
            service.moveSequence();
            expect(service.isMoving).toBeTrue();
        });
    });

    describe('Avatar handling', () => {
        const avatarPositions: [number, Coords][] = [
            [1, { x: 1, y: 1 }],
            [2, { x: 2, y: 2 }],
        ];
        it('should update avatar positions for each avatar', () => {
            service.placeAvatars(avatarPositions);

            expect((service as any)._avatarCoords[1]).toEqual(avatarPositions[0][1]);
            expect((service as any)._avatarCoords[2]).toEqual(avatarPositions[1][1]);
            expect(boardServiceSpy.updateAvatar).toHaveBeenCalledTimes(avatarPositions.length);
        });

        it('should correctly remove avatar coordinates', () => {
            service.placeAvatars(avatarPositions);

            service.removeAvatarCoords(1);

            expect((service as any)._avatarCoords[1]).toBeFalsy();
            expect((service as any)._avatarCoords[2]).toEqual(avatarPositions[1][1]);
        });
    });

    describe('renderPath', () => {
        it('should highlight the path to the target coordinate', () => {
            const validMoves = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '1-1': { coords: { x: 1, y: 1 }, cost: 1, previous: { x: 0, y: 0 } },
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '2-2': { coords: { x: 2, y: 2 }, cost: 2, previous: { x: 1, y: 1 } },
            };

            (service as any)._turnData = { moves: validMoves };
            (service as any)._validMovesArray = [
                { x: 1, y: 1 },
                { x: 2, y: 2 },
            ];
            const path: Coords[] = [
                { x: 0, y: 0 },
                { x: 1, y: 1 },
                { x: 2, y: 2 },
            ];
            spyOn<any>(service, 'reconstructPath').and.returnValue(path);

            service.renderPath({ x: 2, y: 2 });

            expect((service as any).reconstructPath).toHaveBeenCalledWith({ x: 2, y: 2 }, validMoves);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledTimes(path.length);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 0, y: 0 }, true);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 1 }, true);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 2, y: 2 }, true);
        });

        it('should not highlight path for invalid coordinates', () => {
            const validMoves = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '1-1': { coords: { x: 1, y: 1 }, cost: 1 },
            };

            (service as any)._turnData = { moves: validMoves };
            (service as any)._validMovesArray = [{ x: 1, y: 1 }];

            spyOn<any>(service, 'reconstructPath');

            service.renderPath({ x: 3, y: 3 });

            expect((service as any).reconstructPath).not.toHaveBeenCalled();
            expect(boardServiceSpy.updateIsPath).not.toHaveBeenCalled();
        });

        it('should not attempt to render path if _turnData.moves is undefined', () => {
            (service as any)._turnData = {};
            (service as any)._validMovesArray = [{ x: 1, y: 1 }];

            spyOn<any>(service, 'reconstructPath');

            service.renderPath({ x: 1, y: 1 });

            expect((service as any).reconstructPath).not.toHaveBeenCalled();
            expect(boardServiceSpy.updateIsPath).not.toHaveBeenCalled();
        });
    });

    describe('removePath', () => {
        it('should clear all highlighted path cells', () => {
            (service as any)._currentPath = [
                { x: 0, y: 0 },
                { x: 1, y: 1 },
                { x: 2, y: 2 },
            ];

            service.removePath();

            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledTimes((service as any)._currentPath.length);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 0, y: 0 }, false);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 1 }, false);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 2, y: 2 }, false);
        });

        it('should handle empty path gracefully', () => {
            (service as any)._currentPath = [];

            service.removePath();

            expect(boardServiceSpy.updateIsPath).not.toHaveBeenCalled();
        });
    });

    describe('warpPlayer', () => {
        it('should update avatar position and reset state after warping', () => {
            const avatarWarp: AvatarWarp = {
                avatar: 1,
                coords: { x: 5, y: 5 },
            };

            // eslint-disable-next-line @typescript-eslint/naming-convention
            (service as any)._avatarCoords = { 1: { x: 1, y: 1 } };
            (service as any)._validMovesArray = [{ x: 2, y: 2 }];
            (service as any)._currentPath = [
                { x: 1, y: 1 },
                { x: 2, y: 2 },
            ];
            (service as any)._turnData = { moves: {}, actions: [] };

            spyOn<any>(service, 'removeValidMoves');
            spyOn<any>(service, 'updateValidActions');

            service.warpPlayer(avatarWarp);

            expect(boardServiceSpy.moveAvatar).toHaveBeenCalledWith({ x: 1, y: 1 }, { x: 5, y: 5 }, 1);
            expect((service as any)._avatarCoords[1]).toEqual({ x: 5, y: 5 });
            expect((service as any).removeValidMoves).toHaveBeenCalled();
            expect((service as any).updateValidActions).toHaveBeenCalledWith(false);
            expect((service as any)._validMovesArray).toEqual([]);
            expect((service as any)._currentPath).toEqual([]);
            expect((service as any)._turnData).toEqual({});
        });
    });

    describe('reconstructPath', () => {
        it('should correctly reconstruct path from end point to start', () => {
            const validMoves = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '0-0': { coords: { x: 0, y: 0 }, cost: 0 },
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '1-1': { coords: { x: 1, y: 1 }, cost: 1, previous: { x: 0, y: 0 } },
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '2-2': { coords: { x: 2, y: 2 }, cost: 2, previous: { x: 1, y: 1 } },
            };

            const endCoords = { x: 2, y: 2 };

            helperServiceSpy.toString.and.callFake((coords: Coords) => {
                return `${coords.x}-${coords.y}`;
            });

            const path = (service as any).reconstructPath(endCoords, validMoves);

            expect(path).toEqual([
                { x: 2, y: 2 },
                { x: 1, y: 1 },
                { x: 0, y: 0 },
            ]);
            expect((service as any)._currentPath).toEqual(path);
        });

        it('should handle single-point paths', () => {
            const validMoves = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '1-1': { coords: { x: 1, y: 1 }, cost: 1 }, // No previous
            };

            const endCoords = { x: 1, y: 1 };

            const path = (service as any).reconstructPath(endCoords, validMoves);

            expect(path).toEqual([{ x: 1, y: 1 }]);
            expect((service as any)._currentPath).toEqual(path);
        });
    });

    describe('private method: removeValidMoves', () => {
        it('should unhighlight all valid moves', () => {
            (service as any)._validMovesArray = [
                { x: 1, y: 1 },
                { x: 2, y: 2 },
            ];

            (service as any)._currentPath = [
                { x: 0, y: 0 },
                { x: 1, y: 1 },
            ];

            (service as any).removeValidMoves();

            expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledTimes(2);
            expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 1, y: 1 }, false);
            expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 2, y: 2 }, false);

            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledTimes(2);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 0, y: 0 }, false);
            expect(boardServiceSpy.updateIsPath).toHaveBeenCalledWith({ x: 1, y: 1 }, false);
            expect((service as any)._currentPath).toEqual([]);
        });

        it('should handle undefined _validMovesArray gracefully', () => {
            (service as any)._validMovesArray = undefined;
            (service as any)._currentPath = [{ x: 1, y: 1 }];

            (service as any).removeValidMoves();

            expect(boardServiceSpy.updateIsHighlighted).not.toHaveBeenCalled();
            expect(boardServiceSpy.updateIsPath).not.toHaveBeenCalled();
        });

        it('should handle undefined _currentPath gracefully', () => {
            (service as any)._validMovesArray = [{ x: 1, y: 1 }];
            (service as any)._currentPath = undefined;

            (service as any).removeValidMoves();

            expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 1, y: 1 }, false);
            expect(boardServiceSpy.updateIsPath).not.toHaveBeenCalled();
        });
    });

    describe('private method: updateValidMoves', () => {
        it('should highlight all valid moves', () => {
            const validMoves = {
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '1-1': { coords: { x: 1, y: 1 }, cost: 1 },
                // eslint-disable-next-line @typescript-eslint/naming-convention
                '2-2': { coords: { x: 2, y: 2 }, cost: 2 },
            };

            helperServiceSpy.getValidMovesArray.and.returnValue([
                { x: 1, y: 1 },
                { x: 2, y: 2 },
            ]);

            (service as any).updateValidMoves(validMoves);

            expect(helperServiceSpy.getValidMovesArray).toHaveBeenCalledWith(validMoves);
            expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledTimes(2);
            expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 1, y: 1 }, true);
            expect(boardServiceSpy.updateIsHighlighted).toHaveBeenCalledWith({ x: 2, y: 2 }, true);
            expect((service as any)._validMovesArray).toEqual([
                { x: 1, y: 1 },
                { x: 2, y: 2 },
            ]);
        });
    });

    describe('private method: updateValidActions', () => {
        it('should update action cells when action mode is enabled', () => {
            (service as any)._turnData = {
                actions: [
                    { x: 3, y: 3 },
                    { x: 4, y: 4 },
                ],
            };
            (service as any)._currentPath = [];

            (service as any).updateValidActions(true);

            expect(boardServiceSpy.updateIsAction).toHaveBeenCalledTimes(2);
            expect(boardServiceSpy.updateIsAction).toHaveBeenCalledWith({ x: 3, y: 3 }, true);
            expect(boardServiceSpy.updateIsAction).toHaveBeenCalledWith({ x: 4, y: 4 }, true);
            expect((service as any)._currentPath).toEqual([
                { x: 3, y: 3 },
                { x: 4, y: 4 },
            ]);
        });

        it('should update action cells when action mode is disabled', () => {
            (service as any)._turnData = {
                actions: [
                    { x: 3, y: 3 },
                    { x: 4, y: 4 },
                ],
            };
            (service as any)._currentPath = [];

            (service as any).updateValidActions(false);

            expect(boardServiceSpy.updateIsAction).toHaveBeenCalledTimes(2);
            expect(boardServiceSpy.updateIsAction).toHaveBeenCalledWith({ x: 3, y: 3 }, false);
            expect(boardServiceSpy.updateIsAction).toHaveBeenCalledWith({ x: 4, y: 4 }, false);
            expect((service as any)._currentPath).toEqual([
                { x: 3, y: 3 },
                { x: 4, y: 4 },
            ]);
        });

        it('should do nothing when _turnData or actions are undefined', () => {
            (service as any)._turnData = undefined;
            (service as any).updateValidActions(true);
            expect(boardServiceSpy.updateIsAction).not.toHaveBeenCalled();

            (service as any)._turnData = {};
            (service as any).updateValidActions(true);
            expect(boardServiceSpy.updateIsAction).not.toHaveBeenCalled();
        });
    });
});
