import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance } from 'sinon';
import { HelperService } from '@app-server/services/helper/helper.service';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';

describe('GameplayService', () => {
    let service: GameplayService;
    let helper: SinonStubbedInstance<HelperService>;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayService,
                { provide: HelperService, useValue: helper },
            ],
        }).compile();

        service = module.get<GameplayService>(GameplayService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
