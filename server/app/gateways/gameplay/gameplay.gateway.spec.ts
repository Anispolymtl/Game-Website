import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { GameplayGateway } from './gameplay.gateway';

describe('GameplayGateway', () => {
    let gateway: GameplayGateway;
    let gameplayService: SinonStubbedInstance<GameplayService>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;

    beforeEach(async () => {
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);

        gameplayService = createStubInstance<GameplayService>(GameplayService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                GameplayGateway,
                { provide: GameplayService, useValue: gameplayService },
                { provide: RoomStateService, useValue: mockRoomService },
            ],
        }).compile();

        gateway = module.get<GameplayGateway>(GameplayGateway);
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });
});
