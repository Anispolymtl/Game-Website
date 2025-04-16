import { ChatRepository } from '@app-server/model/database/chat/chat.repository';
import { ChatService } from '@app-server/services/chat/chat.service';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ChatGateway } from './chat.gateway';
import { ChatModule } from './chat.module';

describe('ChatModule', () => {
    it('should compile the module', async () => {
        const module = await Test.createTestingModule({
            imports: [ChatModule],
        }).compile();

        expect(module).toBeDefined();
    });

    it('should provide the ChatGateway', async () => {
        const module = await Test.createTestingModule({
            imports: [ChatModule],
        }).compile();

        const gateway = module.get<ChatGateway>(ChatGateway);
        expect(gateway).toBeDefined();
    });

    it('should have the correct providers and exports', () => {
        // Obtenir les métadonnées du module
        const metadata = Reflect.getMetadata('providers', ChatModule);

        // Vérifier que tous les fournisseurs nécessaires sont présents
        expect(metadata).toContain(Logger);
        expect(metadata).toContain(ChatGateway);
        expect(metadata).toContain(ChatService);
        expect(metadata).toContain(ChatRepository);

        // Vérifier les exports
        const exports = Reflect.getMetadata('exports', ChatModule);
        expect(exports).toContain(ChatGateway);
    });
}); 