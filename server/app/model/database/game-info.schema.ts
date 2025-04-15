import {
    BoardSizeKey,
    MAX_DESCRIPTION_CHARACTERS,
    MAX_NAME_CHARACTERS,
    MIN_DESCRIPTION_CHARACTERS,
    MIN_NAME_CHARACTERS,
    VALID_BOARD_SIZES
} from '@common/constants';
import { GameMode } from '@common/enums';
import { BoardTile } from '@common/interfaces';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { boardTileSchema } from './board-tile.schema';

export type GameInfoDocument = HydratedDocument<GameInfoSchema>;

@Schema()
export class GameInfoSchema {
    @Prop({
        required: true, unique: true,
        minlength: [MIN_NAME_CHARACTERS, `Le nom doit avoir au minimum ${MIN_NAME_CHARACTERS} charactères`],
        maxlength: [MAX_NAME_CHARACTERS, `Le nom doit avoir au maximum ${MAX_NAME_CHARACTERS} charactères`]
    })
    name: string;

    @Prop({
        required: true,
        minlength: [MIN_DESCRIPTION_CHARACTERS, `La description doit avoir au minimum ${MIN_DESCRIPTION_CHARACTERS} charactères`],
        maxlength: [MAX_DESCRIPTION_CHARACTERS, `La description doit avoir au maximum ${MAX_DESCRIPTION_CHARACTERS} charactères`]
    })
    description: string;

    @Prop({ required: true })
    gameMode: GameMode;

    @Prop({ required: true })
    modifDate: Date;

    @Prop({ required: true })
    visibility: boolean;

    @Prop({
        required: true,
        enum: Object.keys(VALID_BOARD_SIZES),
    })
    size: BoardSizeKey;

    @Prop({
        required: true,
        type: [[boardTileSchema]],
        _id: false,
    })
    board: BoardTile[][];
}
export const gameInfoSchema = SchemaFactory.createForClass(GameInfoSchema);

