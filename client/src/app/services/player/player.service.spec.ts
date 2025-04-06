import { TestBed } from '@angular/core/testing';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { DiceOption, emptyPlayer } from '@common/constants';
import { AvatarImage, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

describe('PlayerService', () => {
    let service: PlayerService;
    let mockPlayer: Player;
    let mockPlayerList: Player[];
    let mockSocketService: jasmine.SpyObj<SocketClientService>;
    let mockImages: AvatarImage[];

    beforeEach(() => {
        mockPlayer = {
            id: '135',
            name: 'Player 1',
            avatar: 1,
            score: 0,
            roomId: '123',
            isOrganizer: false,
            isVirtual: false,
            isReady: true,
            isPlaying: true,
            isActive: true,
            isWinner: false,
            attributes: {
                attack: 10,
                defense: 5,
                speed: 6,
                health: 4,
                maxHealth: 8,
                movement: 5,
                action: 4,
                evade: 3,
                d4: DiceOption.ATTACK,
                d6: DiceOption.DEFENSE,
            },
            inventory: [],
        };

        mockPlayerList = [mockPlayer];

        // Create mock images with the same structure as initialImages
        mockImages = [
            { index: 0, link: 'assets/avatars/0.png', visible: true, isTaken: false, ownerId: '' },
            { index: 1, link: 'assets/avatars/1.png', visible: false, isTaken: false, ownerId: '' },
            { index: 2, link: 'assets/avatars/2.png', visible: false, isTaken: false, ownerId: '' },
        ];

        mockSocketService = jasmine.createSpyObj('SocketClientService', ['off', 'emit', 'on']);

        TestBed.configureTestingModule({
            providers: [PlayerService, { provide: 'SocketClientService', useValue: mockSocketService }],
        });

        service = TestBed.inject(PlayerService);
        service['socketService'] = mockSocketService;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should set and get current player', () => {
        service.setCurrentPlayer(mockPlayer);
        expect(service.getPlayer).toBe(mockPlayer);
    });

    it('should set and get playerList', () => {
        service.setPlayerList(mockPlayerList);
        expect(service.getRoomPlayerCount).toBe(mockPlayerList.length);
        expect(service.getPlayerList).toBe(mockPlayerList);
    });

    it('should correctly get attributes', () => {
        service.setCurrentPlayer(mockPlayer);
        const attributes = service.getAttributes();
        expect(attributes.vie).toBe(mockPlayer.attributes.health);
        expect(attributes.rapidite).toBe(mockPlayer.attributes.speed);
        expect(attributes.attaque).toBe(mockPlayer.attributes.attack);
        expect(attributes.defense).toBe(mockPlayer.attributes.defense);
    });

    it('should correctly update avatar', () => {
        service.updateAvatar(mockPlayer);
        expect(service['socketService'].emit).toHaveBeenCalledWith(SocketEvent.avatarSelected, mockPlayer);
    });

    it('should correctly check avatar availability', () => {
        const playerWithAvatar = { ...mockPlayer, avatar: 1 };
        service.setPlayerList([playerWithAvatar]);

        const result = service.checkAvatarAvailability(mockImages);

        const expectedResult = [
            { index: 0, link: 'assets/avatars/0.png', visible: true, isTaken: false, ownerId: '' },
            { index: 1, link: 'assets/avatars/1.png', visible: false, isTaken: true, ownerId: '' }, // Now taken
            { index: 2, link: 'assets/avatars/2.png', visible: false, isTaken: false, ownerId: '' },
        ];

        expect(result).toEqual(expectedResult);
    });

    it('should validate player by emitting validateCurrentPlayer event', () => {
        service.validatePlayer(mockPlayer);
        expect(service['socketService'].emit).toHaveBeenCalledWith(SocketEvent.validateCurrentPlayer, mockPlayer);
    });

    it('should remove previous socket listeners before setting up new ones', () => {
        service['setupSocketListeners']();

        expect(mockSocketService.off).toHaveBeenCalledWith(SocketEvent.updatePlayersList, jasmine.any(Function));
        expect(mockSocketService.off).toHaveBeenCalledWith(SocketEvent.updateCurrentPlayer, jasmine.any(Function));
        expect(mockSocketService.off).toHaveBeenCalledWith(SocketEvent.scoreIncreased, jasmine.any(Function));
    });

    it('should update players list when receiving updatePlayersList event', () => {
        const updatedList = [...mockPlayerList, { ...mockPlayer, id: '136', name: 'Player 2' }];
        spyOn(service['playerListSubject'], 'next');

        service['updatedPlayerListListener'](updatedList);

        expect(service.getPlayerList).toEqual(updatedList);
        expect(service['playerListSubject'].next).toHaveBeenCalledWith(updatedList);
    });

    it('should not update players list when receiving undefined', () => {
        service.setPlayerList(mockPlayerList);
        spyOn(service['playerListSubject'], 'next');

        service['updatedPlayerListListener'](undefined);

        expect(service.getPlayerList).toEqual(mockPlayerList);
        expect(service['playerListSubject'].next).not.toHaveBeenCalled();
    });

    it('should update current player when receiving updateCurrentPlayer event', () => {
        const updatedPlayer = {
            ...mockPlayer,
            name: 'Updated Player',
            hasFlag: undefined  // Ajout explicite de hasFlag
        };
        spyOn(service['currentPlayerSubject'], 'next');

        service['updateCurrentPlayerListener'](updatedPlayer);

        expect(service.getPlayer).toEqual(updatedPlayer);
        expect(service['currentPlayerSubject'].next).toHaveBeenCalledWith(updatedPlayer);
    });

    it('should not update current player when receiving undefined', () => {
        service.setCurrentPlayer(mockPlayer);
        spyOn(service['currentPlayerSubject'], 'next');

        service['updateCurrentPlayerListener'](undefined);

        expect(service.getPlayer).toEqual(mockPlayer);
        expect(service['currentPlayerSubject'].next).not.toHaveBeenCalled();
    });

    it('should increase player score when receiving scoreIncreased event', () => {
        const playerWithInitialScore = { ...mockPlayer, score: 0 };
        service.setPlayerList([playerWithInitialScore]);
        spyOn(service['playerListSubject'], 'next');

        service['increaseScoreListener'](playerWithInitialScore.name);

        const expectedUpdatedPlayer = { ...playerWithInitialScore, score: 1 };
        expect(service.getPlayerList[0].score).toBe(expectedUpdatedPlayer.score);
        expect(service['playerListSubject'].next).toHaveBeenCalledWith([expectedUpdatedPlayer]);
    });

    it('should not increase score when player name is not found', () => {
        service.setPlayerList(mockPlayerList);
        spyOn(service['playerListSubject'], 'next');

        service['increaseScoreListener']('Non-existent Player');

        expect(service.getPlayerList).toEqual(mockPlayerList);
        expect(service['playerListSubject'].next).not.toHaveBeenCalled();
    });

    it('should initialize with empty player and empty array', () => {
        const newService = new PlayerService(mockSocketService);
        expect(newService.getPlayer).toEqual(emptyPlayer);
        expect(newService.getPlayerList).toEqual([]);
    });

    it('should expose observables for current player and player list', () => {
        expect(service.currentPlayer$).toBeDefined();
        expect(service.playerList$).toBeDefined();
    });

    it('should handle empty player list in checkAvatarAvailability', () => {
        service.setPlayerList([]);
        const result = service.checkAvatarAvailability(mockImages);
        expect(result).toEqual([
            { index: 0, link: 'assets/avatars/0.png', visible: true, isTaken: false, ownerId: '' },
            { index: 1, link: 'assets/avatars/1.png', visible: false, isTaken: false, ownerId: '' },
            { index: 2, link: 'assets/avatars/2.png', visible: false, isTaken: false, ownerId: '' },
        ]);
    });

    it('should mark multiple avatars as taken in checkAvatarAvailability', () => {
        const playerWithAvatar1 = { ...mockPlayer, id: '1', avatar: 1 };
        const playerWithAvatar2 = { ...mockPlayer, id: '2', avatar: 2 };
        service.setPlayerList([playerWithAvatar1, playerWithAvatar2]);

        const result = service.checkAvatarAvailability(mockImages);

        const expectedResult = [
            { index: 0, link: 'assets/avatars/0.png', visible: true, isTaken: false, ownerId: '' },
            { index: 1, link: 'assets/avatars/1.png', visible: false, isTaken: true, ownerId: '' },
            { index: 2, link: 'assets/avatars/2.png', visible: false, isTaken: true, ownerId: '' },
        ];

        expect(result).toEqual(expectedResult);
    });

    it('should handle players with undefined avatars', () => {
        const playerWithUndefinedAvatar = { ...mockPlayer, avatar: undefined };
        service.setPlayerList([playerWithUndefinedAvatar]);

        const result = service.checkAvatarAvailability(mockImages);

        expect(result).toEqual(mockImages);
    });
});
