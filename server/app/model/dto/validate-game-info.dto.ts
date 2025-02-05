import { BoardSizeKey, GameMode, ValidBoardSizes } from "@common/constants";
import { ApiProperty } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsDate, IsDefined, IsEnum, IsString, ValidateNested } from "class-validator";
import { BoardTile } from "../database/board-tile.schema";
import { BoardTileDto } from "./board-tile.dto";
import { Type } from "class-transformer";

export class GameInfoDto {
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
    gamemode: GameMode;

    @ApiProperty()
    @IsString()
    @IsDefined()
    imageLink: string;

    @ApiProperty()
    @IsDate()
    @IsDefined()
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