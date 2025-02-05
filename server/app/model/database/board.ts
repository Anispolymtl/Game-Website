import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document} from 'mongoose';
import { BoardTile} from '@common/interfaces';
import { tileSchema } from './tile';
import { BoardConfig, BoardSizeKey, GameMode, ValidBoardSizes} from '@common/constants';

@Schema()

export class GameInfoSchema extends Document {  
    @Prop({required : true, defaultValue: false})
    gamemode: GameMode;

    @Prop({ required: true, defaultValue: null})
    imageLink: string; 

    @Prop({ required: true })
    modifDate: Date;

    @Prop({ required: true, default: false }) 
    visibility: boolean;

    @Prop({ required: true,unique : true, validate :{validator(name) {
        return (name.length >= BoardConfig.MIN_NAME_CHAR_LENGTH && name.length <= BoardConfig.MAX_NAME_CHAR_LENGTH);
    }},
        message: 'The board name must containt between 3 and 200 characters'})
    name: string;


    @Prop({ 
      required: true,
      enum: ['SMALL', 'MEDIUM', 'LARGE'],
      default: 'SMALL'
    }) 
    size: BoardSizeKey;
    
    @Prop({
        required: true,
        type: [[tileSchema]],
        _id: false,
        validate: {
          validator (value: BoardTile[][]) {
            const [rows,cols] = ValidBoardSizes[this.size];
            if (value.flat().length !== rows*cols) {
              this.invalidate('board', `Board dimensions needs to be ${rows} x ${cols}.`);
              return false;
            }
            return true;
          },
        },
      })
      board: BoardTile[][];

      @Prop({ required: true, validate :{validator(name) {
        return (name.length >= BoardConfig.MIN_DESCRIPTION_CHARACTERS && name.length <= BoardConfig.MAX_DESCRIPTION_CHARACTERS);
    }},
        message: 'The board description must containt between 3 and 700 characters'})
      descriptionText: string;
}
export const gameInfoSchema = SchemaFactory.createForClass(GameInfoSchema);// We have a lint error if we respect the PascalCase convention
