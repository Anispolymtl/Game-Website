import { GameInfoSchema, gameInfoSchema } from '@app-server/model/database/game-info.schema';
import { BoardValidationLoggerService } from '@app-server/services/board-validation-logger/board-validation-logger.service';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
import { Module } from '@nestjs/common'; // copie temporaire pour tester chatGPT
import { MongooseModule } from '@nestjs/mongoose';
import { BoardController } from './board.controller';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: GameInfoSchema.name, schema: gameInfoSchema, collection: 'gameInfos' }]),
    ],
    controllers: [BoardController],
    providers: [GameInfoService, BoardValidationService, BoardValidationLoggerService],
})
export class BoardModule {}
