import { Module } from '@nestjs/common'; // copie temporaire pour tester chatGPT
import { BoardController } from './board.controller';
import { BoardService } from '@app-server/services/board/board.service';
import { MongooseModule } from '@nestjs/mongoose';
import { GameInfoSchema, gameInfoSchema } from '@app-server/model/database/board';
import { PreviewService } from '@app-server/services/preview/preview.service';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: GameInfoSchema.name, schema: gameInfoSchema, collection: 'boardsData' }])
    ],
    controllers: [BoardController],
    providers: [BoardService, PreviewService],
})
export class BoardModule {}
