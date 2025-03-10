import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';

describe('GameplayService', () => {
    let service: GameplayService;
    let mockHelper: SinonStubbedInstance<HelperService>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;

    beforeEach(async () => {
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayService,
                { provide: HelperService, useValue: mockHelper },
                { provide: RoomStateService, useValue: mockRoomService },
            ],
        }).compile();

        service = module.get<GameplayService>(GameplayService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
