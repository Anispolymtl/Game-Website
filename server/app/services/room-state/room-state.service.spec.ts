import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { RoomStateService } from './room-state.service';

describe('RoomStateService', () => {
    let service: RoomStateService;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;

    beforeEach(async () => {
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                RoomStateService,
                { provide: RoomStateService, useValue: mockRoomService },
            ],
        }).compile();

        service = module.get<RoomStateService>(RoomStateService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
