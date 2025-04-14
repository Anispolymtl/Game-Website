import { TestBed } from '@angular/core/testing';
import { PlayerService } from '@app/services/player/player.service';
import { ItemType } from '@common/enums';
import { Player } from '@common/interfaces';
import { PlayerInventoryService } from './player-inventory.service';

describe('PlayerInventoryService', () => {
    let service: PlayerInventoryService;
    let playerServiceSpy: jasmine.SpyObj<PlayerService>;
    let mockPlayer: Player;

    beforeEach(() => {
        mockPlayer = {
            id: 'test-id',
            name: 'Test Player',
            inventory: [ItemType.ATTRIBUTE1, ItemType.FUNCTION1],
        } as Player;

        playerServiceSpy = jasmine.createSpyObj('PlayerService', ['setCurrentPlayer'], {
            getPlayer: mockPlayer,
        });

        TestBed.configureTestingModule({
            providers: [PlayerInventoryService, { provide: PlayerService, useValue: playerServiceSpy }],
        });

        service = TestBed.inject(PlayerInventoryService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('removeItem', () => {
        it('should remove item at valid slot index', () => {
            const slotIndex = 0;
            const expectedInventory = [ItemType.NONE, ItemType.FUNCTION1];
            const expectedPlayer = { ...mockPlayer, inventory: expectedInventory };

            service.removeItem(slotIndex);

            expect(playerServiceSpy.setCurrentPlayer).toHaveBeenCalledWith(expectedPlayer);
        });

        it('should not modify inventory for invalid slot index (negative)', () => {
            service.removeItem(-1);

            expect(playerServiceSpy.setCurrentPlayer).not.toHaveBeenCalled();
        });

        it('should not modify inventory for invalid slot index (too large)', () => {
            service.removeItem(mockPlayer.inventory.length);

            expect(playerServiceSpy.setCurrentPlayer).not.toHaveBeenCalled();
        });

        it('should create new inventory array without modifying original', () => {
            const originalInventory = [...mockPlayer.inventory];

            service.removeItem(0);

            expect(mockPlayer.inventory).toEqual(originalInventory);
            expect(playerServiceSpy.setCurrentPlayer).toHaveBeenCalled();
            const calledPlayer = playerServiceSpy.setCurrentPlayer.calls.first().args[0];
            expect(calledPlayer.inventory).not.toBe(mockPlayer.inventory);
        });
    });

    describe('resetInventory', () => {
        it('should reset inventory to empty slots', () => {
            const expectedInventory = [ItemType.NONE, ItemType.NONE];
            const expectedPlayer = { ...mockPlayer, inventory: expectedInventory };

            service.resetInventory();

            expect(playerServiceSpy.setCurrentPlayer).toHaveBeenCalledWith(expectedPlayer);
        });

        it('should create new inventory array without modifying original', () => {
            const originalInventory = [...mockPlayer.inventory];

            service.resetInventory();

            expect(mockPlayer.inventory).toEqual(originalInventory);
            expect(playerServiceSpy.setCurrentPlayer).toHaveBeenCalled();
            const calledPlayer = playerServiceSpy.setCurrentPlayer.calls.first().args[0];
            expect(calledPlayer.inventory).not.toBe(mockPlayer.inventory);
        });

        it('should maintain inventory size of 2 slots', () => {
            service.resetInventory();

            expect(playerServiceSpy.setCurrentPlayer).toHaveBeenCalled();
            const calledPlayer = playerServiceSpy.setCurrentPlayer.calls.first().args[0];
            expect(calledPlayer.inventory.length).toBe(2);
        });
    });
});
