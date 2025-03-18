import { CharacterMovementService } from '@app-server/services/character-movement/character-movement.service';
import { CombatService } from '@app-server/services/combat/combat.service';
import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';

describe('GameplayService', () => {
    let service: GameplayService;
    let mockHelper: SinonStubbedInstance<HelperService>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;
    let mockMovementService: SinonStubbedInstance<CharacterMovementService>;
    let mockCombatService: SinonStubbedInstance<CombatService>;
    let mockEmitEmitter: SinonStubbedInstance<EventEmitter2>;

    beforeEach(async () => {
        mockHelper = createStubInstance<HelperService>(HelperService);
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);
        mockMovementService = createStubInstance<CharacterMovementService>(CharacterMovementService);
        mockCombatService = createStubInstance<CombatService>(CombatService);
        mockEmitEmitter = createStubInstance<EventEmitter2>(EventEmitter2);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayService,
                { provide: HelperService, useValue: mockHelper },
                { provide: RoomStateService, useValue: mockRoomService },
                { provide: CharacterMovementService, useValue: mockMovementService },
                { provide: CombatService, useValue: mockCombatService },
                { provide: EventEmitter2, useValue: mockEmitEmitter },
            ],
        }).compile();

        service = module.get<GameplayService>(GameplayService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
