import { Injectable } from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { GameInfoSchema } from '@app-server/model/database/game-info.schema';


@Injectable()
export class BoardService {
    private boardModel: Model<GameInfoSchema>;

    constructor(@InjectModel(GameInfoSchema.name) boardModel: Model<GameInfoSchema>) {
        this.boardModel = boardModel;
    }
    async getBoardByName(name: string): Promise<GameInfoSchema> {
        return this.boardModel.findOne({ name }).exec();
    }

    async createBoard(boardData: Partial<GameInfoSchema>): Promise<GameInfoSchema> {
        try {
            const newBoard = new this.boardModel(boardData);
            return await newBoard.save();
        } catch (error) { // gestion d,erreur propose par Tabine
            throw new Error(`Failed to create board: ${error.message}`);
        }
    }
    async updateBoardByName(name: string, updateData: Partial<GameInfoSchema>): Promise<GameInfoSchema> {
        const updatedBoard = await this.boardModel.findOneAndUpdate(
            { name },
            updateData,
            { new: true }
        ).exec();

        if (!updatedBoard) {
            throw new Error(`Board with name ${name} not found`);
        }

        return updatedBoard;
    }


    async getAllBoards(visibilityParsing: boolean): Promise<GameInfoSchema[]> {
        if (visibilityParsing) {
            return this.boardModel.find({ visibility: true }).exec();
        } else {
            return this.boardModel.find().exec();
        }
    }

    async removeBoard(name: string) {
        return this.boardModel.findOneAndDelete({ name }).exec();
    }
}
