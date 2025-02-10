import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { GameInfoController } from './controllers/game-info/game-info.controller';
import { ImageModule } from './image/image.module';
import { gameInfoSchema, GameInfoSchema } from './model/database/game-info.schema';
import { BoardValidationLoggerService } from './services/board-validation-logger/board-validation-logger.service';
import { BoardValidationService } from './services/board-validation/board-validation.service';
import { GameInfoService } from './services/game-info/game-info.service';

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
        ImageModule,
        MongooseModule.forFeature([{ name: GameInfoSchema.name, schema: gameInfoSchema, collection: 'gameInfos' }]),
        ServeStaticModule.forRoot({
            rootPath: join(__dirname, '..', 'public'),
        })
    ],
    controllers: [GameInfoController],
    providers: [ChatGateway, Logger, BoardValidationService, BoardValidationLoggerService, GameInfoService],
})
export class AppModule {}