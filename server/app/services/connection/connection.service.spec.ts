import { GameplayService } from '@app-server/services/gameplay/gameplay.service';
import { PlayerService } from '@app-server/services/player/player.service';
import { RoomStateService } from '@app-server/services/room-state/room-state.service';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { ConnectionService } from './connection.service';

describe('ConnectionService', () => {
    let service: ConnectionService;
    let mockPlayerService: SinonStubbedInstance<PlayerService>;
    let mockRoomService: SinonStubbedInstance<RoomStateService>;
    let mockGameplayService: SinonStubbedInstance<GameplayService>;
    // let mockSocket: Partial<Socket>;

    beforeEach(async () => {
        mockPlayerService = createStubInstance<PlayerService>(PlayerService);
        mockRoomService = createStubInstance<RoomStateService>(RoomStateService);
        mockGameplayService = createStubInstance<GameplayService>(GameplayService);

        const mockRooms = new Set<string>();
        mockRooms.add('test-socket-id');

        // mockSocket = {
        //     id: 'test-socket-id',
        //     rooms: mockRooms,
        //     join: jest.fn(),
        //     leave: jest.fn()
        // };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ConnectionService,
                { provide: PlayerService, useValue: mockPlayerService },
                { provide: RoomStateService, useValue: mockRoomService },
                { provide: GameplayService, useValue: mockGameplayService },
            ],
        }).compile();

        service = module.get<ConnectionService>(ConnectionService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    // describe('joinRoom', () => {
    // it('should generate a new room code when roomId is null', () => {
    //     const response = service.joinRoom(mockSocket as Socket, null);
    //     expect(response.success).toBeTruthy();
    //     expect(response.roomId).toBeDefined();
    //     expect(response.roomId.length).toBe(MAX_ROOM_CHARACTERS);
    //     expect(mockSocket.join).toHaveBeenCalledWith(response.roomId);
    // });

    // it('should return error when room code is invalid', () => {
    //     const response = service.joinRoom(mockSocket as Socket, '5678');
    //     expect(response.success).toBeFalsy();
    //     expect(response.error).toContain('existe pas');
    // });

    // it('should return error when room is full', () => {
    //     playerService.isRoomFull.returns(true);
    //     const response = service.joinRoom(mockSocket as Socket, '1234');
    //     expect(response.success).toBeFalsy();
    //     expect(response.error).toContain('pleine');
    //     expect(playerService.toggleRoomLock.calledOnce).toBeTruthy();
    // });

    // it('should return error when room is locked', () => {
    //     playerService.isRoomFull.returns(false);
    //     playerService.isRoomLocked.returns(true);
    //     const response = service.joinRoom(mockSocket as Socket, '1234');
    //     expect(response.success).toBeFalsy();
    //     expect(response.error).toContain('barré');
    // });

    // it('should join existing room successfully', () => {
    //     playerService.isRoomFull.returns(false);
    //     playerService.isRoomLocked.returns(false);
    //     const response = service.joinRoom(mockSocket as Socket, '1234');
    //     expect(response.success).toBeTruthy();
    //     expect(response.roomId).toBe('1234');
    //     expect(mockSocket.join).toHaveBeenCalledWith('1234');
    // });
    // });

    // describe('leaveRoom', () => {
    //     it('should throw error when access code is invalid', () => {
    //         expect(() => service.leaveRoom(mockSocket as Socket, '5678')).toThrow('Invalid code given');
    //     });

    //     it('should leave room successfully when player is removed', () => {
    //         playerService.removePlayer.returns(true);

    //         service.leaveRoom(mockSocket as Socket, '1234');

    //         expect(mockSocket.leave).toHaveBeenCalledWith('1234');
    //         expect(playerService.removePlayer.calledWith(mockSocket)).toBeTruthy();
    //     });

    //     it('should leave room successfully when player is not removed', () => {
    //         playerService.removePlayer.returns(false);

    //         service.leaveRoom(mockSocket as Socket, '1234');

    //         expect(mockSocket.leave).toHaveBeenCalledWith('1234');
    //         expect(playerService.removePlayer.calledWith(mockSocket)).toBeTruthy();
    //     });
    // });

    // describe('private methods', () => {
    //     describe('generateAccessCode', () => {
    //         it('should generate unique access code', () => {
    //             // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //             const generateAccessCode = (service as any).generateAccessCode.bind(service);
    //             const code = generateAccessCode();

    //             expect(code).toMatch(/^\d{4}$/);
    //             expect(parseInt(code, 10)).toBeLessThanOrEqual(MAX_ROOM_NUMBER);
    //             expect(parseInt(code, 10)).toBeGreaterThan(0);
    //         });
    //     });

    // describe('isAccessCodeValid', () => {
    // it('should return true for valid access code', () => {
    //     // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //     const isAccessCodeValid = (service as any).isAccessCodeValid.bind(service);

    //     expect(isAccessCodeValid('1234')).toBeTruthy();
    // });

    // it('should return false for invalid access code format', () => {
    //     // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //     const isAccessCodeValid = (service as any).isAccessCodeValid.bind(service);

    //     expect(isAccessCodeValid('12345')).toBeFalsy();
    //     expect(isAccessCodeValid('123')).toBeFalsy();
    //     expect(isAccessCodeValid('abcd')).toBeFalsy();
    // });

    // it('should return false for non-existing access code', () => {
    //     // eslint-disable-next-line @typescript-eslint/no-explicit-any
    //     const isAccessCodeValid = (service as any).isAccessCodeValid.bind(service);

    //     expect(isAccessCodeValid('5678')).toBeFalsy();
    // });
    // });
    // });
});