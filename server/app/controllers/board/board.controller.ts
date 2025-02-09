import { GameInfoSchema } from '@app-server/model/database/gameInfo';
// import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
// import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { BoardService } from '@app-server/services/board/board.service';
import { PreviewService } from '@app-server/services/preview/preview.service';
import { GameInfo } from '@common/interfaces';
import { Body, Controller, Delete, Get, Logger, Param, Post, Put, Query, Res } from '@nestjs/common';
import { ApiBody, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';

@Controller('boards')
export class BoardController {
    private readonly logger = new Logger(BoardController.name);
    private readonly _boardService: BoardService;
    private readonly _previewService: PreviewService;

    // constructor(private readonly boardService: BoardService, private readonly boardValidationService: BoardValidationService) {}
    constructor(private readonly boardService: BoardService) {}
    @Post('/')
    @ApiOperation({ summary: ' Create and Store a new board' })
    @ApiBody({})
    // temporarily use the schema as the verification, DTO not found
    async createBoard(@Body() gameInfoDto: GameInfoSchema, @Res() res: Response) {
        this.logger.error(' Data received :', gameInfoDto);
        // const logs: Log[] = this.boardValidationService.validateGame(gameInfoDto);

        // if (logs.length !== 0) res.status(HttpStatus.BAD_REQUEST).send(logs);
        if (0) {}
        else {
            this._boardService.createBoard(gameInfoDto);
        }
    }

    @Delete(':name')
    @ApiOperation({ summary: ' Delete a board with its name' })
    async removeBoard(@Param('name') name: string): Promise<GameInfo> {
        return this._boardService.removeBoard(name);
    }

    @Get()
    @ApiOperation({ summary: ' Fetch all boards ' })
    async getAllBoards(@Query('visibilityParsing') visibilityParsing: string): Promise<GameInfo[]> {
        return this._boardService.getAllBoards(visibilityParsing === 'true');

    }

    @Put(':name')
    @ApiOperation({ summary: ' Update a board with its name' })
    @ApiBody({})
    async updateBoard(@Param('name') name: string, @Body() updateData: Partial<GameInfoSchema>): Promise<GameInfo> {
        return this._boardService.updateBoardByName(name, updateData);
    }

    @Get(':name')
    async getBoardByName(@Param('name') name: string): Promise<GameInfo> {
        return this._boardService.getBoardByName(name);
    }

    @Get(':name/preview')
    @ApiOperation({ summary: ' obtain the image dynamically from the server' })
    async getBoardPreview(@Param('name') name: string, @Res() res: Response) {
        const board = await this.getBoardByName(name);
        const image = await this._previewService.generatePreview(board);
        res.setHeader('Content-Type', 'image/png');
        res.send(image);
    }
}

