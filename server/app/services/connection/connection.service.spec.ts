import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { ConnectionService } from './connection.service';

describe('ConnectionService', () => {
    let service: ConnectionService;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;

    beforeEach(async () => {
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ConnectionService,
                { provide: RoomStateService, useValue: mockRoomService },
            ],
        }).compile();

        service = module.get<ConnectionService>(ConnectionService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });
});
