import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { GameplayGateway } from './gameplay.gateway';

describe('GameplayGateway', () => {
    let gateway: GameplayGateway;
    let gameplayService: SinonStubbedInstance<GameplayService>;

    beforeEach(async () => {
        gameplayService = createStubInstance<GameplayService>(GameplayService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayGateway,
                { provide: GameplayService, useValue: gameplayService },
            ],
        }).compile();

        gateway = module.get<GameplayGateway>(GameplayGateway);
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });
});
