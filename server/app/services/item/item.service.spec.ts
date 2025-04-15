/* eslint-disable max-lines */
import { RoomInfo } from '@app-server/classes/room-info/room-info';
import { ITEM_BONUS_ONE, ITEM_BONUS_TWO } from '@app-server/constants/constants';
import { HelperService } from '@app-server/services/helper/helper.service';
import { DiceOption, ItemType } from '@common/enums';
import { Coords, ItemPickedUpResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Test, TestingModule } from '@nestjs/testing';
import { ItemService } from './item.service';

const DEFAULT_ATTRIBUTE_VALUE = 3;
const DEFAULT_MOVEMENT = DEFAULT_ATTRIBUTE_VALUE;
const DEFAULT_ATTACK = DEFAULT_ATTRIBUTE_VALUE;
const DEFAULT_DEFENSE = DEFAULT_ATTRIBUTE_VALUE;
const DEFAULT_EVADE = DEFAULT_ATTRIBUTE_VALUE;
const TOTAL_NEIGHBOURS = 4;
const MAX_DISTANCE = 10;

describe('ItemService', () => {
    let service: ItemService;
    let helperService: HelperService;
    let mockRoomInfo: RoomInfo;
    let mockPlayer: Player;
    const playerId = 'testPlayer';
    const coords: Coords = { x: 0, y: 0 };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ItemService,
                {
                    provide: HelperService,
                    useValue: {
                        isGameTileFree: jest.fn(),
                        toString: jest.fn(),
                        addCoords: jest.fn(),
                        isValidCoord: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<ItemService>(ItemService);
        helperService = module.get<HelperService>(HelperService);

        mockPlayer = {
            id: playerId,
            name: 'Test Player',
            score: 0,
            isOrganizer: false,
            isVirtual: false,
            isReady: false,
            isPlaying: false,
            isWinner: false,
            isActive: true,
            inventory: [],
            hasFlag: false,
            attributes: {
                movement: DEFAULT_MOVEMENT,
                attack: DEFAULT_ATTACK,
                defense: DEFAULT_DEFENSE,
                speed: 4,
                health: 100,
                maxHealth: 100,
                action: 2,
                evade: DEFAULT_EVADE,
                d4: DiceOption.NONE,
                d6: DiceOption.NONE,
            },
        };

        mockRoomInfo = {
            getBoardTile: jest.fn(),
            getPlayer: jest.fn().mockReturnValue(mockPlayer),
            getPlayerData: jest.fn().mockReturnValue({ player: mockPlayer, coords: { current: coords } }),
            emitToRoom: jest.fn(),
            emitToPlayer: jest.fn(),
            getPlayerList: jest.fn().mockReturnValue([mockPlayer]),
            boardSize: 10,
        } as unknown as RoomInfo;
    });

    describe('handleItemPickup', () => {
        it('should handle flag pickup', () => {
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemPickup(mockRoomInfo, playerId, coords);

            expect(mockPlayer.hasFlag).toBe(true);
            expect(mockPlayer.inventory).toContain(ItemType.FLAG);
            expect(tile.item).toBe(ItemType.NONE);
            expect(mockRoomInfo.emitToRoom).toHaveBeenCalledWith(
                SocketEvent.UpdatePlayersList,
                [mockPlayer]
            );
        });

        it('should handle ATTRIBUTE1 pickup', () => {
            const tile = { item: ItemType.ATTRIBUTE1 };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemPickup(mockRoomInfo, playerId, coords);

            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT + ITEM_BONUS_ONE);
            expect(mockPlayer.attributes.attack).toBe(DEFAULT_ATTACK + ITEM_BONUS_ONE);
            expect(tile.item).toBe(ItemType.NONE);
        });

        it('should handle ATTRIBUTE2 pickup', () => {
            const tile = { item: ItemType.ATTRIBUTE2 };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemPickup(mockRoomInfo, playerId, coords);

            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT - ITEM_BONUS_ONE);
            expect(mockPlayer.attributes.defense).toBe(DEFAULT_DEFENSE + ITEM_BONUS_TWO);
            expect(tile.item).toBe(ItemType.NONE);
        });

        it('should handle inventory full', () => {
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);
            mockPlayer.inventory = [ItemType.ATTRIBUTE1, ItemType.ATTRIBUTE2];

            service.handleItemPickup(mockRoomInfo, playerId, coords);

            expect(mockRoomInfo.emitToPlayer).toHaveBeenCalledWith(
                SocketEvent.InventoryFull,
                { type: ItemType.FLAG, coords },
                playerId,
            );
        });
    });

    describe('handleItemRejection', () => {
        it('should handle item swap', () => {
            mockPlayer.attributes = {
                ...mockPlayer.attributes,
                movement: DEFAULT_MOVEMENT,
                attack: DEFAULT_ATTACK,
                defense: DEFAULT_DEFENSE
            };

            mockPlayer.inventory = [ItemType.ATTRIBUTE1, ItemType.NONE];
            mockPlayer.attributes.movement += ITEM_BONUS_ONE;
            mockPlayer.attributes.attack += ITEM_BONUS_ONE;

            const itemResponse: ItemPickedUpResponse = {
                type: ItemType.FLAG,
                rejected: ItemType.ATTRIBUTE1,
                coords,
            };
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemRejection(mockRoomInfo, itemResponse, playerId);

            expect(mockPlayer.inventory[0]).toBe(ItemType.FLAG);
            expect(tile.item).toBe(ItemType.ATTRIBUTE1);
            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT);
            expect(mockPlayer.attributes.attack).toBe(DEFAULT_ATTACK);
        });

        it('should handle flag swap', () => {
            mockPlayer.inventory = [ItemType.FLAG, ItemType.NONE];
            mockPlayer.hasFlag = true;
            const itemResponse: ItemPickedUpResponse = {
                type: ItemType.ATTRIBUTE1,
                rejected: ItemType.FLAG,
                coords,
            };
            const tile = { item: ItemType.ATTRIBUTE1 };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemRejection(mockRoomInfo, itemResponse, playerId);

            expect(mockPlayer.hasFlag).toBe(false);
            expect(tile.item).toBe(ItemType.FLAG);
        });

        it('should handle flag pickup swap', () => {
            mockPlayer.inventory = [ItemType.ATTRIBUTE1, ItemType.NONE];
            mockPlayer.hasFlag = false;
            const itemResponse: ItemPickedUpResponse = {
                type: ItemType.FLAG,
                rejected: ItemType.ATTRIBUTE1,
                coords,
            };
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemRejection(mockRoomInfo, itemResponse, playerId);

            expect(mockPlayer.hasFlag).toBe(true);
            expect(mockPlayer.inventory[0]).toBe(ItemType.FLAG);
            expect(tile.item).toBe(ItemType.ATTRIBUTE1);
        });

        it('should handle case when item is not rejected', () => {
            mockPlayer.inventory = [ItemType.ATTRIBUTE1, ItemType.NONE];
            const itemResponse: ItemPickedUpResponse = {
                type: ItemType.FLAG,
                rejected: null,
                coords,
            };
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemRejection(mockRoomInfo, itemResponse, playerId);

            expect(tile.item).toBe(null);
            expect(mockRoomInfo.emitToRoom).toHaveBeenCalledWith(
                SocketEvent.ItemAdded,
                expect.objectContaining({ type: null })
            );
        });

        it('should handle case when rejected item is not in inventory', () => {
            mockPlayer.inventory = [ItemType.ATTRIBUTE2, ItemType.NONE];
            const itemResponse: ItemPickedUpResponse = {
                type: ItemType.FLAG,
                rejected: ItemType.ATTRIBUTE1,
                coords,
            };
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemRejection(mockRoomInfo, itemResponse, playerId);

            expect(tile.item).toBe(ItemType.ATTRIBUTE1);
            expect(mockRoomInfo.emitToRoom).toHaveBeenCalledWith(
                SocketEvent.ItemAdded,
                expect.objectContaining({ type: ItemType.ATTRIBUTE1 })
            );
        });

        it('should handle ATTRIBUTE2 swap', () => {
            mockPlayer.attributes = {
                ...mockPlayer.attributes,
                movement: DEFAULT_MOVEMENT - ITEM_BONUS_ONE,
                defense: DEFAULT_DEFENSE + ITEM_BONUS_TWO
            };

            mockPlayer.inventory = [ItemType.ATTRIBUTE2, ItemType.NONE];

            const itemResponse: ItemPickedUpResponse = {
                type: ItemType.FLAG,
                rejected: ItemType.ATTRIBUTE2,
                coords,
            };
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemRejection(mockRoomInfo, itemResponse, playerId);

            expect(mockPlayer.inventory[0]).toBe(ItemType.FLAG);
            expect(tile.item).toBe(ItemType.ATTRIBUTE2);
            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT);
            expect(mockPlayer.attributes.defense).toBe(DEFAULT_DEFENSE);
        });
    });

    describe('handleItemsDrop', () => {
        beforeEach(() => {
            helperService.isGameTileFree = jest.fn().mockReturnValue(true);
            helperService.toString = jest.fn().mockReturnValue('0,0');
            helperService.addCoords = jest.fn().mockReturnValue({ x: 0, y: 1 });
            helperService.isValidCoord = jest.fn().mockReturnValue(true);

            mockPlayer.attributes = {
                ...mockPlayer.attributes,
                movement: DEFAULT_MOVEMENT,
                attack: DEFAULT_ATTACK,
                defense: DEFAULT_DEFENSE
            };
        });

        it('should handle dropping ATTRIBUTE1 items', () => {
            mockPlayer.inventory = [ItemType.ATTRIBUTE1];
            mockPlayer.attributes.movement += ITEM_BONUS_ONE;
            mockPlayer.attributes.attack += ITEM_BONUS_ONE;

            const tile = { item: ItemType.NONE };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemsDrop(mockRoomInfo, playerId);

            expect(mockPlayer.inventory).toHaveLength(0);
            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT);
            expect(mockPlayer.attributes.attack).toBe(DEFAULT_ATTACK);
        });

        it('should handle dropping ATTRIBUTE2 items', () => {
            mockPlayer.inventory = [ItemType.ATTRIBUTE2];
            mockPlayer.attributes.movement -= ITEM_BONUS_ONE;
            mockPlayer.attributes.defense += ITEM_BONUS_TWO;

            const tile = { item: ItemType.NONE };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemsDrop(mockRoomInfo, playerId);

            expect(mockPlayer.inventory).toHaveLength(0);
            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT);
            expect(mockPlayer.attributes.defense).toBe(DEFAULT_DEFENSE);
        });

        it('should handle dropping items with free tile available', () => {
            mockPlayer.inventory = [ItemType.FLAG];
            mockPlayer.hasFlag = true;

            helperService.isGameTileFree = jest.fn().mockReturnValue(true);
            const tile = { item: ItemType.NONE };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemsDrop(mockRoomInfo, playerId);

            expect(mockPlayer.inventory).toHaveLength(0);
            expect(mockPlayer.hasFlag).toBe(false);
            expect(tile.item).toBe(ItemType.FLAG);
            expect(mockRoomInfo.emitToRoom).toHaveBeenCalledWith(
                SocketEvent.ItemAdded,
                { type: ItemType.FLAG, coords }
            );
        });

        it('should handle dropping items when no free tiles are available', () => {
            mockPlayer.inventory = [ItemType.ATTRIBUTE1, ItemType.FLAG];
            mockPlayer.hasFlag = true;
            mockPlayer.attributes.movement += ITEM_BONUS_ONE;
            mockPlayer.attributes.attack += ITEM_BONUS_ONE;

            helperService.isGameTileFree = jest.fn().mockReturnValue(false);
            const tile = { item: ItemType.NONE };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemsDrop(mockRoomInfo, playerId);

            expect(mockPlayer.inventory).toHaveLength(0);
            expect(mockPlayer.hasFlag).toBe(false);
            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT);
            expect(mockPlayer.attributes.attack).toBe(DEFAULT_ATTACK);
        });

        it('should handle dropping items when coordinates are invalid', () => {
            mockPlayer.inventory = [ItemType.ATTRIBUTE1, ItemType.FLAG];
            mockPlayer.hasFlag = true;
            mockPlayer.attributes.movement += ITEM_BONUS_ONE;
            mockPlayer.attributes.attack += ITEM_BONUS_ONE;

            helperService.isValidCoord = jest.fn().mockReturnValue(false);
            const tile = { item: ItemType.NONE };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemsDrop(mockRoomInfo, playerId);

            expect(mockPlayer.inventory).toHaveLength(0);
            expect(mockPlayer.hasFlag).toBe(false);
            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT);
            expect(mockPlayer.attributes.attack).toBe(DEFAULT_ATTACK);
        });

        it('should handle NONE item type', () => {
            mockPlayer.inventory = [ItemType.NONE, ItemType.FLAG];
            mockPlayer.hasFlag = true;

            const tile = { item: ItemType.NONE };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemsDrop(mockRoomInfo, playerId);

            expect(mockPlayer.inventory).toHaveLength(0);
            expect(mockPlayer.hasFlag).toBe(false);
            expect(mockRoomInfo.emitToRoom).toHaveBeenCalledWith(
                SocketEvent.ItemAdded,
                expect.objectContaining({ type: ItemType.FLAG })
            );
        });
    });

    describe('handleCondItemEffect', () => {
        it('should apply CONDITION1 effect', () => {
            const attacker = { ...mockPlayer, inventory: [ItemType.CONDITION1] };
            const defender = { ...mockPlayer };

            service.handleCondItemEffect(attacker, defender, true);

            expect(attacker.attributes.attack).toBe(DEFAULT_ATTACK + ITEM_BONUS_TWO);
        });

        it('should apply CONDITION2 effect', () => {
            const attacker = { ...mockPlayer };
            const defender = { ...mockPlayer, inventory: [ItemType.CONDITION2] };

            service.handleCondItemEffect(attacker, defender, true);

            expect(defender.attributes.defense).toBe(DEFAULT_DEFENSE + ITEM_BONUS_TWO);
        });

        it('should remove effects when add is false', () => {
            const attacker = { ...mockPlayer, inventory: [ItemType.CONDITION1] };
            const defender = { ...mockPlayer, inventory: [ItemType.CONDITION2] };

            service.handleCondItemEffect(attacker, defender, false);

            expect(attacker.attributes.attack).toBe(DEFAULT_ATTACK - ITEM_BONUS_TWO);
            expect(defender.attributes.defense).toBe(DEFAULT_DEFENSE - ITEM_BONUS_TWO);
        });
    });

    describe('handleFUNCTION2ItemEffect', () => {
        it('should return true when player has FUNCTION2', () => {
            mockPlayer.inventory = [ItemType.FUNCTION2];

            const result = service.handleFUNCTION2ItemEffect(mockRoomInfo, playerId);

            expect(result).toBe(true);
        });

        it('should return false when player does not have FUNCTION2', () => {
            mockPlayer.inventory = [ItemType.ATTRIBUTE1];

            const result = service.handleFUNCTION2ItemEffect(mockRoomInfo, playerId);

            expect(result).toBe(false);
        });
    });

    describe('findNearestFreeTile', () => {
        it('should find the nearest free tile', () => {
            const currentCoords = { x: 0, y: 0 };
            helperService.isGameTileFree = jest.fn()
                .mockReturnValueOnce(false)
                .mockReturnValueOnce(true);
            helperService.addCoords = jest.fn()
                .mockReturnValueOnce({ x: 0, y: 1 })
                .mockReturnValueOnce({ x: 1, y: 0 })
                .mockReturnValueOnce({ x: 0, y: -1 })
                .mockReturnValueOnce({ x: -1, y: 0 });
            helperService.toString = jest.fn()
                .mockReturnValueOnce('0,0')
                .mockReturnValueOnce('0,1')
                .mockReturnValueOnce('1,0')
                .mockReturnValueOnce('0,-1')
                .mockReturnValueOnce('-1,0');
            helperService.isValidCoord = jest.fn().mockReturnValue(true);

            const result = service['findNearestFreeTile'](mockRoomInfo, currentCoords, 'player-id');

            expect(result).toEqual({ x: 0, y: 1 });
            expect(helperService.isGameTileFree).toHaveBeenCalledTimes(2);
            expect(helperService.isValidCoord).toHaveBeenCalledTimes(TOTAL_NEIGHBOURS);
            expect(helperService.isValidCoord).toHaveBeenCalledWith({ x: 0, y: 1 }, MAX_DISTANCE);
            expect(helperService.isValidCoord).toHaveBeenCalledWith({ x: 1, y: 0 }, MAX_DISTANCE);
            expect(helperService.isValidCoord).toHaveBeenCalledWith({ x: 0, y: -1 }, MAX_DISTANCE);
            expect(helperService.isValidCoord).toHaveBeenCalledWith({ x: -1, y: 0 }, MAX_DISTANCE);
        });

        it('should return null if no free tile is found', () => {
            const currentCoords = { x: 0, y: 0 };
            helperService.isGameTileFree = jest.fn().mockReturnValue(false);
            helperService.addCoords = jest.fn().mockReturnValue({ x: 0, y: 1 });
            helperService.toString = jest.fn().mockReturnValue('some_key');
            helperService.isValidCoord = jest.fn().mockReturnValue(false);

            const result = service['findNearestFreeTile'](mockRoomInfo, currentCoords, 'player-id');

            expect(result).toBeNull();
            expect(helperService.isGameTileFree).toHaveBeenCalledTimes(1);
            expect(helperService.isValidCoord).toHaveBeenCalledTimes(TOTAL_NEIGHBOURS);
        });

        it('should handle valid coords that are not free', () => {
            const currentCoords = { x: 0, y: 0 };
            helperService.isGameTileFree = jest.fn().mockReturnValue(false);
            helperService.toString = jest.fn()
                .mockReturnValue('0,0')
                .mockReturnValue('0,1')
                .mockReturnValue('1,0')
                .mockReturnValue('0,-1')
                .mockReturnValue('-1,0');
            helperService.addCoords = jest.fn()
                .mockReturnValueOnce({ x: 0, y: 1 })
                .mockReturnValueOnce({ x: 1, y: 0 })
                .mockReturnValueOnce({ x: 0, y: -1 })
                .mockReturnValueOnce({ x: -1, y: 0 })
                .mockReturnValue({ x: 99, y: 99 });
            helperService.isValidCoord = jest.fn()
                .mockReturnValueOnce(true)
                .mockReturnValueOnce(true)
                .mockReturnValue(false);

            const result = service['findNearestFreeTile'](mockRoomInfo, currentCoords, 'player-id');

            expect(result).toBeNull();
            expect(helperService.isGameTileFree).toHaveBeenCalledTimes(1);
            expect(helperService.isValidCoord).toHaveBeenCalledTimes(TOTAL_NEIGHBOURS);
        });
    });
});
