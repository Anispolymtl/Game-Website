import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { CombatService } from './combat.service';

describe('CombatService', () => {
    let service: CombatService;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;
    let mockEmitEmitter: SinonStubbedInstance<EventEmitter2>;

    beforeEach(async () => {
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);
        mockEmitEmitter = createStubInstance<EventEmitter2>(EventEmitter2);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatService,
                { provide: RoomStateService, useValue: mockRoomService },
                { provide: EventEmitter2, useValue: mockEmitEmitter },
            ],
        }).compile();

        service = module.get<CombatService>(CombatService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
