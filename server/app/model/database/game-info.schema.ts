import { BoardSizeKey, GameMode, MAX_DESCRIPTION_CHARACTERS, MAX_NAME_CHARACTERS, MIN_DESCRIPTION_CHARACTERS, MIN_NAME_CHARACTERS, ValidBoardSizes } from '@common/constants';
import { BoardTile } from '@common/interfaces';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { boardTileSchema } from './board-tile.schema';

export type GameInfoDocument = HydratedDocument<GameInfo>;

@Schema()
export class GameInfo {
    @Prop({
        required: true, unique: true,
        minlength: [MIN_NAME_CHARACTERS, `Name must be at least ${MIN_NAME_CHARACTERS} characters long`],
        maxlength: [MAX_NAME_CHARACTERS, `Name must be at most ${MAX_NAME_CHARACTERS} characters long`]
    })
    name: string;

    @Prop({
        required: true,
        minlength: [MIN_DESCRIPTION_CHARACTERS, `Description must be at least ${MIN_DESCRIPTION_CHARACTERS} characters long`],
        maxlength: [MAX_DESCRIPTION_CHARACTERS, `Description must be at most ${MAX_DESCRIPTION_CHARACTERS} characters long`]
    })
    descriptionText: string;

    @Prop({ required: true })
    gamemode: GameMode;

    @Prop({ required: true, default: '' })
    imageLink: string;

    @Prop({ required: true })
    modifDate: Date;

    @Prop({ required: true })
    visibility: boolean;

    @Prop({
        required: true,
        enum: Object.keys(ValidBoardSizes),
    })
    size: BoardSizeKey;

    @Prop({
        required: true,
        type: [[boardTileSchema]],
        _id: false,
        // validate: {
        //     validator(value: BoardTile[][]) {
        //         const [rows, cols] = ValidBoardSizes[this.size];
        //         if (value.flat().length !== rows * cols) {
        //             this.invalidate('board', `Board dimensions needs to be ${rows} x ${cols}.`);
        //             return false;
        //         }
        //         return true;
        //     },
        // },
    })
    board: BoardTile[][];
}
export const gameInfoSchema = SchemaFactory.createForClass(GameInfo);// We have a lint error if we respect the PascalCase convention
