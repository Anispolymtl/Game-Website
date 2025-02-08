import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { GameInfoService } from '@app-server/services/board/game-info.service';
import { Log } from '@common/interfaces';
import { Body, Controller, Delete, Get, HttpStatus, Logger, Param, Post, Put, Query, Res } from '@nestjs/common';
import { ApiBody, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';

@Controller('boards')
export class BoardController {
    private readonly logger = new Logger(BoardController.name);

    constructor(private readonly gameInfoService: GameInfoService, private readonly boardValidationService: BoardValidationService) {}

    @Post('/')
    @ApiOperation({ summary: ' Create and Store a new board' })
    @ApiBody({})
    async addGameInfo(@Body() gameInfoDto: GameInfoDto, @Res() res: Response) {
        try {
            const logs: Log[] = await this.gameInfoService.addGameInfo(gameInfoDto);

            if (logs.length !== 0) res.status(HttpStatus.BAD_REQUEST).send(logs);
            else res.status(HttpStatus.CREATED).send(logs);

        } catch {
            const logs: Log = { title: "Server error while attempting to save the game", errors: [] };
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send(logs);
        }
    }

    @Put('/')
    @ApiOperation({ summary: ' Update a board with its name' })
    @ApiBody({})
    async updateBoard(@Body() gameInfoDto: GameInfoDto, @Res() res: Response) {
        try {
            this.logger.error(' Data received :', gameInfoDto);
            const logs: Log[] = await this.gameInfoService.updateGameInfo(gameInfoDto);

            if (logs.length !== 0) res.status(HttpStatus.BAD_REQUEST).send(logs);
            else res.status(HttpStatus.OK).send(logs);

        } catch {
            const logs: Log = { title: "Server error while attempting to save the game", errors: [] };
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send(logs);
        }
    }

    @Delete('/:id')
    @ApiOperation({ summary: ' Delete a board' })
    async removeBoard(@Param('id') id: string, @Res() res: Response) {
        try {
            const status = await this.gameInfoService.removeBoard(id) ? HttpStatus.NO_CONTENT : HttpStatus.NOT_FOUND;
            res.status(status).send();
        } catch {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send();
        }
    }

    @Get()
    @ApiOperation({ summary: ' Fetch all boards ' })
    async getAllBoards(@Query('visibilityParsing') visibilityParsing: string, @Res() res: Response) {
        try {
            const games = await this.gameInfoService.getAllGames(visibilityParsing === 'true');
            Logger.log(games);
            res.status(HttpStatus.OK).send(games);
        } catch (error) {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ message: error.message });
        }
    }

    // @Get(':id')
    // async getBoardById(@Param('id') id: string, @Res() res: Response) {
    //     try {
    //         const board = await this.gameInfoService.getBoardById(id);

    //         if (board) res.status(HttpStatus.OK).send(board);
    //         else res.status(HttpStatus.NOT_FOUND).send({ message: "Board not found" });
    //     } catch (error) {
    //         res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ message: error.message });
    //     }
    // }
}

