import { ItemType, TileType } from '@common/constants';
import { IsEnum } from 'class-validator';

export class BoardTileDto {
    @IsEnum(TileType)
    type: TileType;

    @IsEnum(ItemType)
    item: ItemType;
}