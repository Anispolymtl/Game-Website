import { Logger, Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { ChatRepository } from './chat.repository';
import { ChatService } from './chat.service';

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