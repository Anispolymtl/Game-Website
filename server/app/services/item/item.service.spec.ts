import { RoomInfo } from '@app-server/classes/room-info/roomInfo';
import { ITEM_BONUS_ONE, ITEM_BONUS_TWO } from '@app-server/constants/constants';
import { HelperService } from '@app-server/services/helper/helper.service';
import { DiceOption, ItemType } from '@common/constants';
import { Coords, ItemPickedUpResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { Test, TestingModule } from '@nestjs/testing';
import { ItemService } from './item.service';

const DEFAULT_ATTRIBUTE_VALUE = 3;
const DEFAULT_MOVEMENT = DEFAULT_ATTRIBUTE_VALUE;
const DEFAULT_ATTACK = DEFAULT_ATTRIBUTE_VALUE;
const DEFAULT_DEFENSE = DEFAULT_ATTRIBUTE_VALUE;
const DEFAULT_EVADE = DEFAULT_ATTRIBUTE_VALUE;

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
                SocketEvent.updatePlayersList,
                [mockPlayer]
            );
        });

        it('should handle ATTR1 pickup', () => {
            const tile = { item: ItemType.ATTR1 };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemPickup(mockRoomInfo, playerId, coords);

            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT + ITEM_BONUS_ONE);
            expect(mockPlayer.attributes.attack).toBe(DEFAULT_ATTACK + ITEM_BONUS_ONE);
            expect(tile.item).toBe(ItemType.NONE);
        });

        it('should handle ATTR2 pickup', () => {
            const tile = { item: ItemType.ATTR2 };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemPickup(mockRoomInfo, playerId, coords);

            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT - ITEM_BONUS_ONE);
            expect(mockPlayer.attributes.defense).toBe(DEFAULT_DEFENSE + ITEM_BONUS_TWO);
            expect(tile.item).toBe(ItemType.NONE);
        });

        it('should handle inventory full', () => {
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);
            mockPlayer.inventory = [ItemType.ATTR1, ItemType.ATTR2];

            service.handleItemPickup(mockRoomInfo, playerId, coords);

            expect(mockRoomInfo.emitToPlayer).toHaveBeenCalledWith(
                SocketEvent.inventoryFull,
                { type: ItemType.FLAG, coords },
                playerId,
            );
        });
    });

    describe('handleItemRejection', () => {
        it('should handle item swap', () => {
            // Réinitialiser les attributs du joueur avant le test
            mockPlayer.attributes = {
                ...mockPlayer.attributes,
                movement: DEFAULT_MOVEMENT,
                attack: DEFAULT_ATTACK,
                defense: DEFAULT_DEFENSE
            };

            mockPlayer.inventory = [ItemType.ATTR1, ItemType.NONE];
            // Simuler l'effet initial de ATTR1
            mockPlayer.attributes.movement += ITEM_BONUS_ONE;
            mockPlayer.attributes.attack += ITEM_BONUS_ONE;

            const itemResponse: ItemPickedUpResponse = {
                type: ItemType.FLAG,
                rejected: ItemType.ATTR1,
                coords,
            };
            const tile = { item: ItemType.FLAG };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemRejection(mockRoomInfo, itemResponse, playerId);

            expect(mockPlayer.inventory[0]).toBe(ItemType.FLAG);
            expect(tile.item).toBe(ItemType.ATTR1);
            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT);
            expect(mockPlayer.attributes.attack).toBe(DEFAULT_ATTACK);
        });

        it('should handle flag swap', () => {
            mockPlayer.inventory = [ItemType.FLAG, ItemType.NONE];
            mockPlayer.hasFlag = true;
            const itemResponse: ItemPickedUpResponse = {
                type: ItemType.ATTR1,
                rejected: ItemType.FLAG,
                coords,
            };
            const tile = { item: ItemType.ATTR1 };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemRejection(mockRoomInfo, itemResponse, playerId);

            expect(mockPlayer.hasFlag).toBe(false);
            expect(tile.item).toBe(ItemType.FLAG);
        });
    });

    describe('handleItemsDrop', () => {
        beforeEach(() => {
            helperService.isGameTileFree = jest.fn().mockReturnValue(true);
            helperService.toString = jest.fn().mockReturnValue('0,0');
            helperService.addCoords = jest.fn().mockReturnValue({ x: 0, y: 1 });
            helperService.isValidCoord = jest.fn().mockReturnValue(true);

            // Réinitialiser les attributs du joueur avant chaque test
            mockPlayer.attributes = {
                ...mockPlayer.attributes,
                movement: DEFAULT_MOVEMENT,
                attack: DEFAULT_ATTACK,
                defense: DEFAULT_DEFENSE
            };
        });

        it('should drop all items', () => {
            mockPlayer.inventory = [ItemType.ATTR1, ItemType.FLAG];
            // Simuler l'effet initial de ATTR1
            mockPlayer.attributes.movement += ITEM_BONUS_ONE;
            mockPlayer.attributes.attack += ITEM_BONUS_ONE;

            mockPlayer.hasFlag = true;
            const tile = { item: ItemType.NONE };
            mockRoomInfo.getBoardTile = jest.fn().mockReturnValue(tile);

            service.handleItemsDrop(mockRoomInfo, playerId);

            expect(mockPlayer.inventory).toHaveLength(0);
            expect(mockPlayer.hasFlag).toBe(false);
            expect(mockPlayer.attributes.movement).toBe(DEFAULT_MOVEMENT);
            expect(mockPlayer.attributes.attack).toBe(DEFAULT_ATTACK);
            expect(mockRoomInfo.emitToRoom).toHaveBeenCalledWith(
                SocketEvent.itemAdded,
                expect.any(Object)
            );
        });
    });

    describe('handleCondItemEffect', () => {
        it('should apply COND1 effect', () => {
            const attacker = { ...mockPlayer, inventory: [ItemType.COND1] };
            const defender = { ...mockPlayer };

            service.handleCondItemEffect(attacker, defender, true);

            expect(attacker.attributes.attack).toBe(DEFAULT_ATTACK + ITEM_BONUS_TWO);
        });

        it('should apply COND2 effect', () => {
            const attacker = { ...mockPlayer };
            const defender = { ...mockPlayer, inventory: [ItemType.COND2] };

            service.handleCondItemEffect(attacker, defender, true);

            expect(defender.attributes.defense).toBe(DEFAULT_DEFENSE + ITEM_BONUS_TWO);
        });

        it('should remove effects when add is false', () => {
            const attacker = { ...mockPlayer, inventory: [ItemType.COND1] };
            const defender = { ...mockPlayer, inventory: [ItemType.COND2] };

            service.handleCondItemEffect(attacker, defender, false);

            expect(attacker.attributes.attack).toBe(DEFAULT_ATTACK - ITEM_BONUS_TWO);
            expect(defender.attributes.defense).toBe(DEFAULT_DEFENSE - ITEM_BONUS_TWO);
        });
    });

    describe('handleFonc2ItemEffect', () => {
        it('should return true when player has FONC2', () => {
            mockPlayer.inventory = [ItemType.FONC2];

            const result = service.handleFonc2ItemEffect(mockRoomInfo, playerId);

            expect(result).toBe(true);
        });

        it('should return false when player does not have FONC2', () => {
            mockPlayer.inventory = [ItemType.ATTR1];

            const result = service.handleFonc2ItemEffect(mockRoomInfo, playerId);

            expect(result).toBe(false);
        });
    });
});

