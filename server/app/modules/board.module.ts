import { GameInfoSchema, gameInfoSchema } from '@app-server/model/database/game-info.schema';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GameInfoController } from '@app-server/controllers/game-info/game-info.controller';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { BoardValidationLoggerService } from '@app-server/services/board-validation-logger/board-validation-logger.service';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: GameInfoSchema.name, schema: gameInfoSchema, collection: 'boardsData' }])
    ],
    controllers: [GameInfoController],
    providers: [GameInfoService, BoardValidationService, BoardValidationLoggerService],
})
export class BoardModule {}
