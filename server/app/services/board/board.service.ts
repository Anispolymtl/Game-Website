import { Injectable } from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { GameInfo } from '@app-server/model/database/game-info.schema';
import { GameInfoDto } from '@app-server/model/dto/validate-game-info.dto';


@Injectable()
export class BoardService {
    constructor(@InjectModel(GameInfo.name) public gameInfoModel: Model<GameInfo>) {}

    async getBoardByName(name: string): Promise<GameInfo> {
        return this.gameInfoModel.findOne({ name }).exec();
    }

    async createBoard(gameInfoDto: GameInfoDto): Promise<GameInfo> {
        try {
            const newBoard = new this.gameInfoModel(gameInfoDto);
            return await newBoard.save();
        } catch (error) { // gestion d,erreur propose par Tabine
            throw new Error(`Failed to create board: ${error.message}`);
        }
    }
    async updateBoardByName(name: string, updateData: Partial<GameInfo>): Promise<GameInfo> {
        const updatedBoard = await this.gameInfoModel.findOneAndUpdate(
            { name },
            updateData,
            { new: true }
        ).exec();

        if (!updatedBoard) {
            throw new Error(`Board with name ${name} not found`);
        }

        return updatedBoard;
    }


    async getAllBoards(visibilityParsing: boolean): Promise<GameInfo[]> {
        if (visibilityParsing) {
            return this.gameInfoModel.find({ visibility: true }).exec();
        } else {
            return this.gameInfoModel.find().exec();
        }
    }

    async removeBoard(name: string) {
        return this.gameInfoModel.findOneAndDelete({ name }).exec();
    }
}
