import { BoardSizeKey, GameMode, ValidBoardSizes } from '@common/constants';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsDate, IsDefined, IsEnum, IsOptional, IsString, ValidateNested } from 'class-validator';
import { BoardTileDto } from './board-tile.dto';

export class GameInfoDto {
    @ApiProperty()
    @IsString()
    @IsOptional()
    _id: string;

    @ApiProperty()
    @IsString()
    @IsDefined()
    name: string;

    @ApiProperty()
    @IsString()
    @IsDefined()
    description: string;

    @ApiProperty()
    @IsEnum(GameMode)
    @IsDefined()
    gameMode: GameMode;

    @ApiProperty()
    @IsString()
    @IsDefined()
    imageLink: string;

    @ApiProperty()
    @IsDate()
    @IsDefined()
    @Type(() => Date)
    modifDate: Date;

    @ApiProperty()
    @IsBoolean()
    @IsDefined()
    visibility: boolean;

    @ApiProperty()
    @IsEnum(Object.keys(ValidBoardSizes))
    @IsDefined()
    size: BoardSizeKey;

    @ApiProperty()
    @IsDefined()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => BoardTileDto)
    board: BoardTileDto[][];
}