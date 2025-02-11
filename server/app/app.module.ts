import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { GameInfoController } from './controllers/game-info/game-info.controller';
import { ImageController } from './controllers/upload/upload.controller';
import { gameInfoSchema, GameInfoSchema } from './model/database/game-info.schema';
import { BoardValidationLoggerService } from './services/board-validation-logger/board-validation-logger.service';
import { BoardValidationService } from './services/board-validation/board-validation.service';
import { GameInfoService } from './services/game-info/game-info.service';
import { HelperService } from './services/helper/helper.service';
import { PreviewImageService } from './services/preview-image/preview-image.service';
import { BoardValidationLoggerController } from './board-validation-logger/board-validation-logger.controller';
import { BoardValidationLoggerService } from './board-validation-logger/board-validation-logger.service';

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
        ServeStaticModule.forRoot({
            rootPath: join(process.cwd(), 'public'),
        })
    ],
    controllers: [GameInfoController, ImageController, BoardValidationLoggerController],
    providers: [ChatGateway, Logger, BoardValidationService, BoardValidationLoggerService, GameInfoService, HelperService, PreviewImageService],
})
export class AppModule {}