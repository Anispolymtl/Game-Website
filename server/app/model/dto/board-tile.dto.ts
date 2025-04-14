import { ItemType, TileType } from '@common/enums';
import { IsEnum } from 'class-validator';

export class BoardTileDto {
    @IsEnum(TileType)
    type: TileType;

    @IsEnum(ItemType)
    item: ItemType;
}