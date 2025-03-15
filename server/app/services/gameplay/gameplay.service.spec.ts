import { CharacterMovementService } from '@app-server/services/character-movement/character-movement.service';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';

describe('GameplayService', () => {
    let service: GameplayService;
    let mockHelper: SinonStubbedInstance<HelperService>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;
    let mockMovementService: SinonStubbedInstance<CharacterMovementService>;

    beforeEach(async () => {
        mockHelper = createStubInstance<HelperService>(HelperService);
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);
        mockMovementService = createStubInstance<CharacterMovementService>(CharacterMovementService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayService,
                { provide: HelperService, useValue: mockHelper },
                { provide: RoomStateService, useValue: mockRoomService },
                { provide: CharacterMovementService, useValue: mockMovementService },
            ],
        }).compile();

        service = module.get<GameplayService>(GameplayService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
