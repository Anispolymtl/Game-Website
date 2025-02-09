import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { GameInfoController } from './controllers/game-info/game-info.controller';
import { gameInfoSchema, GameInfoSchema } from './model/database/game-info.schema';
import { BoardValidationLoggerService } from './services/board-validation-logger/board-validation-logger.service';
import { BoardValidationService } from './services/board-validation/board-validation.service';
import { GameInfoService } from './services/game-info/game-info.service';
import { HelperService } from './services/helper/helper.service';
@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRootAsync({
            imports: [ConfigModule], // ligne ou il faut ajouter le controller
            inject: [ConfigService],
            useFactory: async (config: ConfigService) => ({
                uri: config.get<string>('DATABASE_URL'), // Loaded from .env
            }),
        }),
        MongooseModule.forFeature([{ name: GameInfoSchema.name, schema: gameInfoSchema, collection: 'gameInfos' }]),
    ],
    controllers: [GameInfoController],
    providers: [ChatGateway, Logger, BoardValidationService, BoardValidationLoggerService, GameInfoService, HelperService],
})
export class AppModule {}
