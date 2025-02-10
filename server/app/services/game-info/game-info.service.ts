import { Injectable } from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { GameInfoSchema } from '@app-server/model/database/game-info.schema';
import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { GameInfo, GameInfoHttpResponse, Log } from '@common/interfaces';
import { PreviewImageService } from '@app-server/services/preview-image/preview-image.service';


@Injectable()
export class GameInfoService {
    constructor(@InjectModel(GameInfoSchema.name)
    public gameInfoModel: Model<GameInfoSchema>,
        private readonly validationService: BoardValidationService,
        private readonly previewService: PreviewImageService) {}

    async isNameTaken(name: string, exludeId: string = ''): Promise<boolean> {
        try {
            const game = await this.gameInfoModel.findOne({ name }).exec();
            return game !== null && game._id.toString() !== exludeId;
        } catch (error) {
            throw new Error(`Failed to find name: ${error.message}`);
        }
    }

    async addGameInfo(gameInfoDto: GameInfoDto): Promise<GameInfoHttpResponse> {
        try {
            let id = '';
            const isNameTaken = await this.isNameTaken(gameInfoDto.name);
            const logs: Log[] = this.validationService.validateGame(gameInfoDto, isNameTaken);
            if (logs.length === 0) id = (await this.gameInfoModel.create(gameInfoDto))._id.toString();

            return { id, logs };
        } catch (error) {
            throw new Error(`Failed to create game: ${error.message}`);
        }
    }

    async updateGameInfo(gameInfoDto: GameInfoDto): Promise<GameInfoHttpResponse> {
        try {
            const id = gameInfoDto._id;
            const isNameTaken = await this.isNameTaken(gameInfoDto.name, id);
            const logs: Log[] = this.validationService.validateGame(gameInfoDto, isNameTaken);
            delete gameInfoDto._id;
            if (logs.length === 0) {

                const updatedGame = await this.gameInfoModel.findByIdAndUpdate(
                    id,
                    gameInfoDto,
                    { new: true }
                );

                if (!updatedGame) logs.push({ title: `Game with name ${gameInfoDto.name} not found`, errors: [] });
            }

            return { id, logs };
        } catch (error) {
            throw new Error(`Failed to save game: ${error.message}`);
        }
    }

    async removeBoard(id: string): Promise<boolean> {
        try {
            const objectId = new Types.ObjectId(id);
            const result = await this.gameInfoModel.findByIdAndDelete(objectId);

            if (result) this.previewService.deleteImage(id);
            // Check if this okay
            return result !== null;
        } catch (error) {
            throw new Error(`Failed to delete game: ${error.message}`);
        }
    }

    async getAllGames(visibilityParsing: boolean): Promise<GameInfo[]> {
        try {
            let games: GameInfoSchema[];
            if (visibilityParsing) {
                games = await this.gameInfoModel.find({ visibility: true }).sort({ _id: 1 }).lean().select('-__v').exec();
            } else {
                games = await this.gameInfoModel.find().sort({ _id: 1 }).lean().select('-__v').exec();
            }

            return games as GameInfo[];
        } catch (error) {
            throw new Error(`Failed to find games: ${error.message}`);
        }
    }

    async getBoardById(id: string): Promise<GameInfo | null> {
        try {
            const game: GameInfoSchema = await this.gameInfoModel.findById(id).lean().select('-__v').exec();
            return game as GameInfo;
        } catch (error) {
            throw new Error(`Failed to find board: ${error.message}`);
        }
    }
}
