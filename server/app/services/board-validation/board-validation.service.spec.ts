import { BoardTileDto } from '@app-server/model/dto/board-tile.dto';
import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { BoardValidationLoggerService } from '@app-server/services/board-validation-logger/board-validation-logger.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { GameMode, ItemType, TileType } from '@common/constants';
import { Log } from '@common/interfaces';
import { Test, TestingModule } from '@nestjs/testing';
import { BoardValidationService } from './board-validation.service';

describe('BoardValidationService', () => {
    let service: BoardValidationService;

    let gameInfo: GameInfoDto;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [BoardValidationService, BoardValidationLoggerService, HelperService],
        }).compile();

        service = module.get<BoardValidationService>(BoardValidationService);

        gameInfo = {
            _id: '',
            name: 'Test Game',
            description: 'Test Description',
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            board: Array(10).fill(null).map(() =>
                // eslint-disable-next-line @typescript-eslint/no-magic-numbers
                Array(10).fill(null).map(() => {
                    const tile = new BoardTileDto();
                    tile.type = TileType.BASE;
                    tile.item = ItemType.NONE;
                    return tile;
                })
            ),
            size: 'SMALL',
            gameMode: GameMode.NORMAL,
            modifDate: new Date(),
            visibility: true,
        };

        gameInfo.board[9][9].item = ItemType.RAND;
        gameInfo.board[9][8].item = ItemType.START;
        gameInfo.board[9][7].item = ItemType.START;
        gameInfo.board[9][6].item = ItemType.RAND;
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('board validity', () => {
        it('should invalidate game with empty board', () => {
            gameInfo.board = [[]];
            const logs: Log[] = service.validateGame(gameInfo, false);
            expect(logs.length).toBe(1);
        });

        it('should validate game with valid board', () => {
            const logs: Log[] = service.validateGame(gameInfo, false);
            expect(logs.length).toBe(0);
        });
    });

    describe('tile accessibility', () => {
        it('should invalidate game with inaccessible tile', () => {
            gameInfo.board[1][0].type = TileType.WALL;
            gameInfo.board[0][1].type = TileType.WALL;

            const logs: Log[] = service.validateGame(gameInfo, false);
            expect(logs.length).toBe(1);
        });

        // eslint-disable-next-line max-len
        it('should consider board with only structure tiles as all tiles accessible even if terrain tile percentage/totale items/starting positions will cause log errors', () => {
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            gameInfo.board = Array(10).fill(null).map(() =>
                // eslint-disable-next-line @typescript-eslint/no-magic-numbers
                Array(10).fill(null).map(() => {
                    const tile = new BoardTileDto();
                    tile.type = TileType.WALL;
                    tile.item = ItemType.NONE;
                    return tile;
                }));

            const logs: Log[] = service.validateGame(gameInfo, false);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(logs.length).toBe(3);
        });
    });

    describe('items', () => {
        it('should invalidate game with item on structural tile', () => {
            gameInfo.board[9][9].type = TileType.WALL;
            gameInfo.board[9][9].item = ItemType.RAND;

            const logs: Log[] = service.validateGame(gameInfo, false);
            expect(logs.length).toBe(1);
        });

        it('should invalidate CTF game with no flags', () => {
            gameInfo.gameMode = GameMode.CTF;

            const logs: Log[] = service.validateGame(gameInfo, false);
            expect(logs.length).toBe(1);
        });
    });

    describe('door placement', () => {
        it('should invalidate game with invalid doors', () => {
            gameInfo.board[2][1].type = TileType.WALL;
            gameInfo.board[1][2].type = TileType.WALL;
            gameInfo.board[2][2].type = TileType.DOOR;

            const logs: Log[] = service.validateGame(gameInfo, false);
            expect(logs.length).toBe(1);
        });

        it('should invalidate a door on the edge of the board', () => {
            gameInfo.board[0][1].type = TileType.DOOR;
            gameInfo.board[0][0].type = TileType.WALL;
            gameInfo.board[0][2].type = TileType.WALL;

            const logs: Log[] = service.validateGame(gameInfo, false);
            expect(logs.length).toBe(1);
        });

        it('should invalidate a door surrounded by walls for invalid door and inaccessible tile', () => {
            gameInfo.board[3][3].type = TileType.DOOR;

            gameInfo.board[2][3].type = TileType.WALL;
            gameInfo.board[3][2].type = TileType.WALL;
            gameInfo.board[4][3].type = TileType.WALL;
            gameInfo.board[3][4].type = TileType.WALL;

            const logs: Log[] = service.validateGame(gameInfo, false);
            expect(logs.length).toBe(2);
        });
    });
});
