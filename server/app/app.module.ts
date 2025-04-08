import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { MongooseModule } from '@nestjs/mongoose';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { GameInfoController } from './controllers/game-info/game-info.controller';
import { UploadController } from './controllers/upload/upload.controller';
import { ChatModule } from './gateways/chat/chat.module';
import { ConnectionGateway } from './gateways/connection/connection.gateway';
import { GameplayGateway } from './gateways/gameplay/gameplay.gateway';
import { gameInfoSchema, GameInfoSchema } from './model/database/game-info.schema';
import { BoardValidationLoggerService } from './services/board-validation-logger/board-validation-logger.service';
import { BoardValidationService } from './services/board-validation/board-validation.service';
import { CharacterMovementService } from './services/character-movement/character-movement.service';
import { CombatService } from './services/combat/combat.service';
import { ConnectionService } from './services/connection/connection.service';
import { GameInfoService } from './services/game-info/game-info.service';
import { GameplayService } from './services/gameplay/gameplay.service';
import { HelperService } from './services/helper/helper.service';
import { ItemService } from './services/item/item.service';
import { PlayerService } from './services/player/player.service';
import { PreviewImageService } from './services/preview-image/preview-image.service';
import { RoomStateService } from './services/room-state/room-state.service';
import { ChatService } from './services/chat/chat.service';

@Module({
    imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRootAsync({
            imports: [
                ConfigModule,
                EventEmitterModule.forRoot(),
            ],
            inject: [ConfigService],
            useFactory: async (config: ConfigService) => ({
                uri: config.get<string>('DATABASE_URL'),
            }),
        }),
        MongooseModule.forFeature([{ name: GameInfoSchema.name, schema: gameInfoSchema, collection: 'gameInfos' }]),
        ServeStaticModule.forRoot({
            rootPath: join(process.cwd(), 'public'),
        }),
        ChatModule
    ],
    controllers: [GameInfoController, UploadController, UploadController],
    // cannot reduce the length of providers
    // eslint-disable-next-line max-len
    providers: [Logger, BoardValidationService, BoardValidationLoggerService, GameInfoService, HelperService, PreviewImageService, ConnectionGateway, ConnectionService, GameplayGateway, PlayerService, GameplayService, RoomStateService, CharacterMovementService, CombatService, ItemService, ChatService],
    exports: [GameInfoService],
})
export class AppModule {}