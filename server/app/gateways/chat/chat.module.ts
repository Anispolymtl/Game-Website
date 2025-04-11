import { ChatRepository } from '@app-server/model/database/chat/chat.repository';
import { ChatService } from '@app-server/services/chat/chat.service';
import { Logger, Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';

@Module({
    providers: [
        Logger,
        ChatGateway,
        ChatService,
        ChatRepository
    ],
    exports: [ChatGateway]
})
export class ChatModule {} 