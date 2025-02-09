import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { BoardModule } from '@app-server/modules/board.module';
import { ImageModule } from '@app-server/image/image.module';
import { MongooseModule } from '@nestjs/mongoose';
import { GameInfoController } from './controllers/game-info/game-info.controller';
import { BoardValidationService } from './services/board-validation/board-validation.service';
import { GameInfoService } from './services/game-info/game-info.service';
import { BoardValidationLoggerService } from './services/board-validation-logger/board-validation-logger.service';
@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRootAsync({
            imports: [ConfigModule, BoardModule],
            inject: [ConfigService],
            useFactory: async (config: ConfigService) => ({
                uri: config.get<string>('DATABASE_URL'),
            }),
        }),
        ImageModule,
    ],
    controllers: [GameInfoController],
    providers: [ChatGateway, Logger, BoardValidationService, BoardValidationLoggerService, GameInfoService],
})
export class AppModule {}
