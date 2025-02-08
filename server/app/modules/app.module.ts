import { DateController } from '@app-server/controllers/date/date.controller';
import { ChatGateway } from '@app-server/gateways/chat/chat.gateway';
import { DateService } from '@app-server/services/date/date.service';
import { PreviewService } from '@app-server/services/preview/preview.service';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { BoardModule } from '@app-server/src/board/board.module';
import { ImageModule } from '@app-server/image/image.module';
import { ImageService } from '@app-server/image/image.service';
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
    controllers: [DateController],
    providers: [ChatGateway, DateService, Logger, PreviewService, ImageService],
})
export class AppModule {}
