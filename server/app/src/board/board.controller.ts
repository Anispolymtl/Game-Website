import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { BoardService } from '@app-server/services/board/board.service';
import { PreviewService } from '@app-server/services/preview/preview.service';
import { GameInfo, Log } from '@common/interfaces';
import { Body, Controller, Delete, Get, HttpStatus, Logger, Param, Post, Put, Query, Res } from '@nestjs/common';
import { ApiBody, ApiOperation } from '@nestjs/swagger';
import { captureRejectionSymbol } from 'events';
import { Response } from 'express';

@Controller('boards')
export class BoardController {
    private readonly logger = new Logger(BoardController.name);

    constructor(private readonly boardService: BoardService, private readonly boardValidationService: BoardValidationService) {}

    @Post('/')
    @ApiOperation({ summary: ' Create and Store a new board' })
    @ApiBody({})
    async createBoard(@Body() gameInfoDto: GameInfoDto, @Res() res: Response) {
        try {
            this.logger.error(' Data received :', gameInfoDto);
            const logs: Log[] = this.boardValidationService.validateGame(gameInfoDto);

            if (logs.length !== 0) res.status(HttpStatus.BAD_REQUEST).send(logs);
            else {
                this.boardService.createBoard(gameInfoDto);
                res.status(HttpStatus.CREATED).send(logs);
            }
        } catch {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send("Erreur lors de la sauvegarde du jeu");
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
}

