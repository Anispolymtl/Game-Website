import {  Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { BoardModule } from '@app-server/modules/board.module';
import { ImageModule } from '@app-server/image/image.module';
import { GameInfoSchema, gameInfoSchema } from '@app-server/model/database/game-info.schema';
import { GameInfoController } from '@app-server/controllers/board/game-info.controller';
import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { BoardValidationService } from '@app-server/services/board-validation/board-validation.service';
import { BoardValidationLoggerService } from '@app-server/services/board-validation-logger/board-validation-logger.service';
import { GameInfoService } from '@app-server/services/game-info/game-info.service';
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
        ImageModule,
        BoardModule,
    ],
    controllers: [GameInfoController],
    providers: [ChatGateway, Logger, BoardValidationService, BoardValidationLoggerService, GameInfoService],
})
export class AppModule {}

