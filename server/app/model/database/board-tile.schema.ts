import { ItemType, TileType } from '@common/constants';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class BoardTile {
    @Prop({
        required: true,
        enum: TileType,
    })
    type: TileType;

    @Prop({
        required: true,
        enum: ItemType,
    })
    item: ItemType;
}

export const boardTileSchema = SchemaFactory.createForClass(BoardTile);
