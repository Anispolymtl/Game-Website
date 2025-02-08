import { DateController } from '@app-server/controllers/date/date.controller';
import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { DateService } from '@app-server/services/date/date.service';
import { PreviewService } from '@app-server/services/preview/preview.service';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { BoardValidationLoggerService } from './services/board-validation-logger/board-validation-logger.service';
import { BoardValidationService } from './services/board-validation/board-validation.service';
import { BoardModule } from './src/board/board.module';
@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRootAsync({
            imports: [ConfigModule, BoardModule], // ligne ou il faut ajouter le controller
            inject: [ConfigService],
            useFactory: async (config: ConfigService) => ({
                uri: config.get<string>('DATABASE_URL'), // Loaded from .env
            }),
        }),
    ],
    controllers: [DateController],
    providers: [ChatGateway, DateService, Logger, PreviewService, BoardValidationService, BoardValidationLoggerService],
})
export class AppModule {}
