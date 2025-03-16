import { HelperService } from '@app-server/services/helper/helper.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { CharacterMovementService } from './character-movement.service';

describe('CharacterMovementService', () => {
    let service: CharacterMovementService;
    let mockHelper: SinonStubbedInstance<HelperService>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;

    beforeEach(async () => {
        mockHelper = createStubInstance<HelperService>(HelperService);
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CharacterMovementService,
                { provide: HelperService, useValue: mockHelper },
                { provide: RoomStateService, useValue: mockRoomService },
            ],
        }).compile();

        service = module.get<CharacterMovementService>(CharacterMovementService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
