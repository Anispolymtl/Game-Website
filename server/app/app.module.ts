import { Logger, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DateController } from '@app-server/controllers/date/date.controller';
import { DateService } from '@app-server/services/date/date.service';
import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { BoardModule } from './src/board/board.module';
import { PreviewService } from '@app-server/services/preview/preview.service';
import { BoardValidationController } from './controllers/board-validation/board-validation.controller';
import { BoardValidationService } from './services/board-validation/board-validation.service';
import { BoardValidationLoggerService } from './services/board-validation-logger/board-validation-logger.service';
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
    controllers: [DateController, BoardValidationController],
    providers: [ChatGateway, DateService, Logger, PreviewService, BoardValidationService, BoardValidationLoggerService],
})
export class AppModule {}
