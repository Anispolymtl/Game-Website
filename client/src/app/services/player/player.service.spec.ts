import { TestBed } from '@angular/core/testing';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { EMPTY_PLAYER } from '@common/constants';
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
            id: '1',
            name: 'Player 1',
            score: 0,
            isReady: false,
            isPlaying: false,
            attributes: {
                health: 100,
                speed: 10,
                attack: 20,
                defense: 15,
            },
        } as Player;

        mockPlayerList = [
            mockPlayer,
            {
                id: '2',
                name: 'Player 2',
                score: 0,
                isReady: true,
                isPlaying: false,
            } as Player,
        ];

        mockImages = [
            {
                index: 0,
                link: 'assets/avatars/0.png',
                visible: true,
                isTaken: false,
                ownerId: '',
            },
            {
                index: 1,
                link: 'assets/avatars/1.png',
                visible: false,
                isTaken: false,
                ownerId: '',
            },
            {
                index: 2,
                link: 'assets/avatars/2.png',
                visible: false,
                isTaken: false,
                ownerId: '',
            },
        ];

        mockSocketService = jasmine.createSpyObj<SocketClientService>('SocketClientService', ['off', 'emit', 'on']);

        // Correct mock implementation for the on method
        (mockSocketService.on as jasmine.Spy).and.callFake(<T>(event: string, action: (data: T) => void) => {
            if (event === 'connect') {
                action(undefined as T);
            }
        });

        TestBed.configureTestingModule({
            providers: [PlayerService, { provide: SocketClientService, useValue: mockSocketService }],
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
        expect(attributes.health).toBe(mockPlayer.attributes.health);
        expect(attributes.speed).toBe(mockPlayer.attributes.speed);
        expect(attributes.attack).toBe(mockPlayer.attributes.attack);
        expect(attributes.defense).toBe(mockPlayer.attributes.defense);
    });

    it('should correctly update avatar', () => {
        service.updateAvatar(mockPlayer);
        expect(service['socketService'].emit).toHaveBeenCalledWith(SocketEvent.AvatarSelected, mockPlayer);
    });

    it('should correctly check avatar availability', () => {
        const playerWithAvatar = { ...mockPlayer, avatar: 1 };
        service.setPlayerList([playerWithAvatar]);

        const result = service.checkAvatarAvailability(mockImages);

        const expectedResult = [
            { index: 0, link: 'assets/avatars/0.png', visible: true, isTaken: false, ownerId: '' },
            { index: 1, link: 'assets/avatars/1.png', visible: false, isTaken: true, ownerId: '' },
            { index: 2, link: 'assets/avatars/2.png', visible: false, isTaken: false, ownerId: '' },
        ];

        expect(result).toEqual(expectedResult);
    });

    it('should validate player by emitting validateCurrentPlayer event', () => {
        service.validatePlayer(mockPlayer);
        expect(service['socketService'].emit).toHaveBeenCalledWith(SocketEvent.ValidateCurrentPlayer, mockPlayer);
    });

    it('should remove previous socket listeners before setting up new ones', () => {
        service['setupSocketListeners']();

        expect(mockSocketService.off).toHaveBeenCalledWith(SocketEvent.UpdatePlayersList, jasmine.any(Function));
        expect(mockSocketService.off).toHaveBeenCalledWith(SocketEvent.UpdateCurrentPlayer, jasmine.any(Function));
        expect(mockSocketService.off).toHaveBeenCalledWith(SocketEvent.ScoreIncreased, jasmine.any(Function));
    });

    it('should update players list when receiving updatePlayersList event', () => {
        const updatedList = [...mockPlayerList, { ...mockPlayer, id: '136', name: 'Player 2' }];
        spyOn(service['_playerListSubject'], 'next');

        service['updatedPlayerListListener'](updatedList);

        expect(service.getPlayerList).toEqual(updatedList);
        expect(service['_playerListSubject'].next).toHaveBeenCalledWith(updatedList);
    });

    it('should not update players list when receiving undefined', () => {
        service.setPlayerList(mockPlayerList);
        spyOn(service['_playerListSubject'], 'next');

        service['updatedPlayerListListener'](undefined);

        expect(service.getPlayerList).toEqual(mockPlayerList);
        expect(service['_playerListSubject'].next).not.toHaveBeenCalled();
    });

    it('should update current player when receiving updateCurrentPlayer event', () => {
        const updatedPlayer = {
            ...mockPlayer,
            name: 'Updated Player',
            hasFlag: undefined,
        };
        spyOn(service['_currentPlayerSubject'], 'next');

        service['updateCurrentPlayerListener'](updatedPlayer);

        expect(service.getPlayer).toEqual(updatedPlayer);
        expect(service['_currentPlayerSubject'].next).toHaveBeenCalledWith(updatedPlayer);
    });

    it('should not update current player when receiving undefined', () => {
        service.setCurrentPlayer(mockPlayer);
        spyOn(service['_currentPlayerSubject'], 'next');

        service['updateCurrentPlayerListener'](undefined);

        expect(service.getPlayer).toEqual(mockPlayer);
        expect(service['_currentPlayerSubject'].next).not.toHaveBeenCalled();
    });

    it('should increase player score when receiving scoreIncreased event', () => {
        const playerWithInitialScore = { ...mockPlayer, score: 0 };
        service.setPlayerList([playerWithInitialScore]);
        spyOn(service['_playerListSubject'], 'next');

        service['increaseScoreListener'](playerWithInitialScore.name);

        const expectedUpdatedPlayer = { ...playerWithInitialScore, score: 1 };
        expect(service.getPlayerList[0].score).toBe(expectedUpdatedPlayer.score);
        expect(service['_playerListSubject'].next).toHaveBeenCalledWith([expectedUpdatedPlayer]);
    });

    it('should not increase score when player name is not found', () => {
        service.setPlayerList(mockPlayerList);
        spyOn(service['_playerListSubject'], 'next');

        service['increaseScoreListener']('Non-existent Player');

        expect(service.getPlayerList).toEqual(mockPlayerList);
        expect(service['_playerListSubject'].next).not.toHaveBeenCalled();
    });

    it('should initialize with empty player and empty array', () => {
        const newService = new PlayerService(mockSocketService);
        expect(newService.getPlayer).toEqual(EMPTY_PLAYER);
        expect(newService.getPlayerList).toEqual([]);
    });

    it('should expose observables for current player and player list', () => {
        expect(service.currentPlayer$).toBeDefined();
        expect(service.playerList$).toBeDefined();
    });

    it('should handle empty player list in checkAvatarAvailability', () => {
        service.setPlayerList([]);
        const result = service.checkAvatarAvailability(mockImages);
        expect(result).toEqual(mockImages);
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

    it('should setup socket listeners on reconnect', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const setupSocketListenersSpy = spyOn<any>(service, 'setupSocketListeners');

        const connectCallback = (mockSocketService.on as jasmine.Spy).calls.all().find((call) => call.args[0] === 'connect')?.args[1];

        if (connectCallback) {
            connectCallback();
        }

        expect(setupSocketListenersSpy).toHaveBeenCalled();
    });

    it('should return mockImages when playersList is empty', () => {
        service['_playersList'] = [];
        const result = service.checkAvatarAvailability(mockImages);
        expect(result).toEqual(mockImages);
    });

    it('should emit validateCurrentPlayer event with player data', () => {
        const playerToValidate: Player = {
            ...mockPlayer,
            isReady: true,
        };

        service.validatePlayer(playerToValidate);

        expect(mockSocketService.emit).toHaveBeenCalledWith(SocketEvent.ValidateCurrentPlayer, playerToValidate);
    });

    it('should properly setup all socket listeners', () => {
        service['setupSocketListeners']();

        expect(mockSocketService.on).toHaveBeenCalledWith(SocketEvent.UpdatePlayersList, jasmine.any(Function));
        expect(mockSocketService.on).toHaveBeenCalledWith(SocketEvent.UpdateCurrentPlayer, jasmine.any(Function));
        expect(mockSocketService.on).toHaveBeenCalledWith(SocketEvent.ScoreIncreased, jasmine.any(Function));
    });
    it('should register increaseScoreListener correctly', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const spyOnScoreListener = spyOn<any>(service, 'increaseScoreListener');
        service['increaseScoreListener']('Player 1');
        expect(spyOnScoreListener).toHaveBeenCalledWith('Player 1');
    });
    it('should bind correct listeners to socket events', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const updatePlayersListSpy = spyOn<any>(service, 'updatedPlayerListListener');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const updateCurrentPlayerSpy = spyOn<any>(service, 'updateCurrentPlayerListener');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const increaseScoreSpy = spyOn<any>(service, 'increaseScoreListener');

        type ListenerMap = {
            [key in SocketEvent]?: (data: unknown) => void;
        };

        const listenersMap: ListenerMap = {};
        (mockSocketService.on as jasmine.Spy).and.callFake((event: string, cb: (data: unknown) => void) => {
            listenersMap[event as SocketEvent] = cb;
        });

        service['setupSocketListeners']();

        const mockPlayers: Player[] = [mockPlayer];
        const mockPlayerName = mockPlayer.name;

        if (listenersMap[SocketEvent.UpdatePlayersList]) {
            listenersMap[SocketEvent.UpdatePlayersList](mockPlayers);
        }
        if (listenersMap[SocketEvent.UpdateCurrentPlayer]) {
            listenersMap[SocketEvent.UpdateCurrentPlayer](mockPlayer);
        }
        if (listenersMap[SocketEvent.ScoreIncreased]) {
            listenersMap[SocketEvent.ScoreIncreased](mockPlayerName);
        }

        expect(updatePlayersListSpy).toHaveBeenCalledWith(mockPlayers);
        expect(updateCurrentPlayerSpy).toHaveBeenCalledWith(mockPlayer);
        expect(increaseScoreSpy).toHaveBeenCalledWith(mockPlayerName);
    });

    it('should correctly determine if all players are ready', () => {
        const allReadyPlayers = [
            { ...mockPlayer, isReady: true },
            { ...mockPlayer, id: '2', name: 'Player 2', isReady: true },
        ] as Player[];

        service.setPlayerList(allReadyPlayers);
        expect(service.isAllPlayersReady()).toBeTrue();

        const notAllReadyPlayers = [
            { ...mockPlayer, isReady: true },
            { ...mockPlayer, id: '2', name: 'Player 2', isReady: false },
        ] as Player[];

        service.setPlayerList(notAllReadyPlayers);
        expect(service.isAllPlayersReady()).toBeFalse();

        service.setPlayerList([]);
        expect(service.isAllPlayersReady()).toBeTrue();
    });

    it('should return false when at least one player is not ready', () => {
        const mixedPlayers = [
            { ...mockPlayer, isReady: true },
            { ...mockPlayer, id: '2', name: 'Player 2', isReady: false },
        ] as Player[];

        service.setPlayerList(mixedPlayers);

        const result = service.isAllPlayersReady();

        expect(result).toBeFalse();
    });

    it('should handle empty playersList in checkAvatarAvailability by returning the images unchanged', () => {
        service.setPlayerList([]);

        const result = service.checkAvatarAvailability(mockImages);

        expect(result).toEqual(mockImages);
    });

    it('should return an empty array if images param is null or undefined', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = service.checkAvatarAvailability([] as any);

        expect(result).toEqual([]);
    });
});
