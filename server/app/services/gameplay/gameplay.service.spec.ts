import { CharacterMovementService } from '@app-server/services/character-movement/character-movement.service';
import { CombatService } from '@app-server/services/combat/combat.service';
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
    let mockCombatService: SinonStubbedInstance<CombatService>;

    beforeEach(async () => {
        mockHelper = createStubInstance<HelperService>(HelperService);
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);
        mockMovementService = createStubInstance<CharacterMovementService>(CharacterMovementService);
        mockCombatService = createStubInstance<CombatService>(CombatService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayService,
                { provide: HelperService, useValue: mockHelper },
                { provide: RoomStateService, useValue: mockRoomService },
                { provide: CharacterMovementService, useValue: mockMovementService },
                { provide: CombatService, useValue: mockCombatService },
            ],
        }).compile();

        service = module.get<GameplayService>(GameplayService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
