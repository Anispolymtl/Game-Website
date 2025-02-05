import { ItemType, TileType } from '@common/constants';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ _id: false })
export class BoardTile {
    @Prop({ required: true })
    type: TileType;

    @Prop({ required: true })
    item: ItemType;
}

export const boardTileSchema = SchemaFactory.createForClass(BoardTile);
