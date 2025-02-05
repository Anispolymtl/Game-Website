import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { TileType, ItemType } from '@common/constants'; 
@Schema({_id : false})
export class Tile {
    @Prop({ required: true, defautValue: 0})
    type: TileType;
    @Prop({ required: true, defaultValue: 0 })
    item: ItemType;
}
export const tileSchema = SchemaFactory.createForClass(Tile);
