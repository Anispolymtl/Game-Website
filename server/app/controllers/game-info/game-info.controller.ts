import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { GameInfoHttpResponse, Log } from '@common/interfaces';
import { Body, Controller, Delete, Get, HttpStatus, Param, Post, Put, Query, Res } from '@nestjs/common';
import { ApiBody, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';

@Controller('game-info')
export class GameInfoController {
    constructor(private readonly gameInfoService: GameInfoService, private readonly boardValidationService: BoardValidationService) {}

    @Post('/')
    @ApiOperation({ summary: ' Create and Store a new board' })
    @ApiBody({})
    async addGameInfo(@Body() gameInfoDto: GameInfoDto, @Res() res: Response) {
        try {
            const data: GameInfoHttpResponse = await this.gameInfoService.addGameInfo(gameInfoDto);

            if (data.logs.length !== 0) res.status(HttpStatus.BAD_REQUEST).send(data);
            else res.status(HttpStatus.CREATED).send(data);

        } catch {
            const logs: Log = { title: 'Server error while attempting to save the game', errors: [] };
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ id: '', logs });
        }
    }

    @Put('/')
    @ApiOperation({ summary: 'Update a board with its name' })
    @ApiBody({})
    async updateBoard(@Body() gameInfoDto: GameInfoDto, @Res() res: Response) {
        try {
            const data: GameInfoHttpResponse = await this.gameInfoService.updateGameInfo(gameInfoDto);

            if (data.logs.length !== 0) res.status(HttpStatus.BAD_REQUEST).send(data);
            else res.status(HttpStatus.OK).send(data);

        } catch {
            const logs: Log = { title: 'Server error while attempting to save the game', errors: [] };
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ id: '', logs });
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

    @Get('/')
    @ApiOperation({ summary: ' Fetch all boards ' })
    async getAllBoards(@Query('visibilityParsing') visibilityParsing: string, @Res() res: Response) {
        try {
            const games = await this.gameInfoService.getAllGames(visibilityParsing === 'true');

            res.status(HttpStatus.OK).send(games);
        } catch (error) {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ message: error.message });
        }
    }

    @Get('/:id')
    async getBoardById(@Param('id') id: string, @Res() res: Response) {
        try {
            const board = await this.gameInfoService.getBoardById(id);

            if (board) res.status(HttpStatus.OK).send(board);
            else res.status(HttpStatus.NOT_FOUND).send({ message: 'Board not found' });
        } catch (error) {
            res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({ message: error.message });
        }
    }
}

