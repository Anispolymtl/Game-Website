import { CombatService } from '@app-server/services/combat/combat.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { CharacterMovementService } from './character-movement.service';

describe('CharacterMovementService', () => {
    let service: CharacterMovementService;
    let mockHelper: SinonStubbedInstance<HelperService>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;
    let mockCombatService: SinonStubbedInstance<CombatService>;

    beforeEach(async () => {
        mockHelper = createStubInstance<HelperService>(HelperService);
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);
        mockCombatService = createStubInstance<CombatService>(CombatService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CharacterMovementService,
                { provide: HelperService, useValue: mockHelper },
                { provide: RoomStateService, useValue: mockRoomService },
                { provide: CombatService, useValue: mockCombatService },
            ],
        }).compile();

        service = module.get<CharacterMovementService>(CharacterMovementService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
