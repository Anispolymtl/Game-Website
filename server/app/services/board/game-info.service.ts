import { Injectable } from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { GameInfoSchema } from '@app-server/model/database/game-info.schema';
import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { GameInfo, Log } from '@common/interfaces';
import { BoardValidationService } from '../board-validation/board-validation.service';


@Injectable()
export class GameInfoService {
    constructor(@InjectModel(GameInfoSchema.name) public gameInfoModel: Model<GameInfoSchema>, private validationService: BoardValidationService) {}

    async addGameInfo(gameInfoDto: GameInfoDto): Promise<Log[]> {
        try {
            const logs: Log[] = this.validationService.validateGame(gameInfoDto);
            if (logs.length === 0) await this.gameInfoModel.create(gameInfoDto);

            return logs;
        } catch (error) {
            throw new Error(`Failed to create game: ${error.message}`);
        }
    }

    async updateGameInfo(id: string, gameInfoDto: GameInfoDto): Promise<Log[]> {
        try {
            const logs: Log[] = this.validationService.validateGame(gameInfoDto);
            if (logs.length === 0) {

                const updatedGame = await this.gameInfoModel.findByIdAndUpdate(
                    id,
                    gameInfoDto,
                    { new: true }
                );

                if (!updatedGame) logs.push({ title: `Game with name ${gameInfoDto.name} not found`, errors: [] });
            }

            return logs;
        } catch (error) {
            throw new Error(`Failed to save game: ${error.message}`);
        }
    }

    async removeBoard(id: string): Promise<boolean> {
        try {
            const result = await this.gameInfoModel.findByIdAndDelete(id);

            // Check if this okay
            return result !== null;
        } catch (error) {
            throw new Error(`Failed to delete game: ${error.message}`);
        }
    }

    // to test
    async getAllGames(visibilityParsing: boolean): Promise<GameInfo[]> {
        try {
            let games: GameInfoSchema[];
            if (visibilityParsing) {
                games = await this.gameInfoModel.find({ visibility: true }).lean().exec();
            } else {
                games = await this.gameInfoModel.find().lean().exec();
            }

            return games as GameInfo[];
        } catch (error) {
            throw new Error(`Failed to find games: ${error.message}`);
        }
    }

    // async getBoardById(id: string): Promise<GameInfo | null> {
    //     try {
    //         return await this.gameInfoModel.findById(id).exec();
    //     } catch (error) {
    //         throw new Error(`Failed to find board: ${error.message}`);
    //     }
    // }
}
