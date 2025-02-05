import { GameInfoSchema, gameInfoSchema } from '@app-server/model/database/game-info.schema';
import { BoardService } from '@app-server/services/board/board.service';
import { PreviewService } from '@app-server/services/preview/preview.service';
import { Module } from '@nestjs/common'; // copie temporaire pour tester chatGPT
import { MongooseModule } from '@nestjs/mongoose';
import { BoardController } from './board.controller';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: GameInfoSchema.name, schema: gameInfoSchema, collection: 'boardsData' }])
    ],
    controllers: [BoardController],
    providers: [BoardService, PreviewService],
})
export class BoardModule {}
