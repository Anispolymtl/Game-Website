import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DateController } from '@app-server/controllers/date/date.controller';
import { DateService } from '@app-server/services/date/date.service';
import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { BoardModule } from './src/board/board.module';
import { PreviewService } from '@app-server/services/preview/preview.service';
import { ImageModule } from './image/image.module';
@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRootAsync({
            imports: [ConfigModule, BoardModule, ImageModule], // ligne ou il faut ajouter le controller
            inject: [ConfigService],
            useFactory: async (config: ConfigService) => ({
                uri: config.get<string>('DATABASE_URL'), // Loaded from .env
            }),
        }),
        ImageModule,
    ],
    controllers: [GameInfoController],
    providers: [ChatGateway, Logger, BoardValidationService, BoardValidationLoggerService, GameInfoService],
})
export class AppModule {}
