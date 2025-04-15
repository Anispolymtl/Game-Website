import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { COMBAT_INFO_TIMER_MS, EMPTY_PLAYER } from '@common/constants';
import { AttackResult, CombatResponse, Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { CombatService } from './combat.service';

describe('CombatService', () => {
    let service: CombatService;
    let socketServiceMock: jasmine.SpyObj<SocketClientService>;
    let playerServiceMock: jasmine.SpyObj<PlayerService>;
    let snackBarMock: jasmine.SpyObj<MatSnackBar>;
    let mockPlayer: Player;

    beforeEach(() => {
        snackBarMock = jasmine.createSpyObj('MatSnackBar', ['open']);
        socketServiceMock = jasmine.createSpyObj('SocketClientService', ['on', 'emit']);
        socketServiceMock.on.and.returnValue();

        mockPlayer = { ...EMPTY_PLAYER, attributes: { evade: 5 } } as Player;
        playerServiceMock = jasmine.createSpyObj('PlayerService', [], {
            getPlayer: mockPlayer,
        });

        TestBed.configureTestingModule({
            imports: [NoopAnimationsModule],
            providers: [
                CombatService,
                { provide: SocketClientService, useValue: socketServiceMock },
                { provide: PlayerService, useValue: playerServiceMock },
                { provide: MatSnackBar, useValue: snackBarMock },
            ],
        });

        service = TestBed.inject(CombatService);
    });

    it('should be created with default values', () => {
        expect(service).toBeTruthy();
        expect(service.diceRolled).toBeFalse();
        expect(service.isInCombat).toBeFalse();
        expect(service.isPlayerTurn).toBeFalse();
        expect(service.attacker).toEqual(EMPTY_PLAYER);
        expect(service.defender).toEqual(EMPTY_PLAYER);
        expect(service.attackerRoll).toBe(0);
        expect(service.defenderRoll).toBe(0);
    });

    it('should configure all socket events on initialization', () => {
        expect(socketServiceMock.on).toHaveBeenCalledWith(SocketEvent.CombatStarted, jasmine.any(Function));
        expect(socketServiceMock.on).toHaveBeenCalledWith(SocketEvent.UpdateCombatants, jasmine.any(Function));
        expect(socketServiceMock.on).toHaveBeenCalledWith(SocketEvent.BeginAttackTurn, jasmine.any(Function));
        expect(socketServiceMock.on).toHaveBeenCalledWith(SocketEvent.CombatInfo, jasmine.any(Function));
        expect(socketServiceMock.on).toHaveBeenCalledWith(SocketEvent.CombatDone, jasmine.any(Function));
        expect(socketServiceMock.on).toHaveBeenCalledWith(SocketEvent.KickedFromGame, jasmine.any(Function));
        expect(socketServiceMock.on).toHaveBeenCalledWith(SocketEvent.UpdateDiceResults, jasmine.any(Function));
    });

    it('should handle combat started event', () => {
        const mockCombatResponse: CombatResponse = {
            attacker: { ...EMPTY_PLAYER, name: 'Attacker' } as Player,
            defender: { ...EMPTY_PLAYER, name: 'Defender' } as Player,
        };
        service['startCombat'](mockCombatResponse);

        expect(service.isInCombat).toBeTrue();
        expect(service.attacker.name).toBe('Attacker');
        expect(service.defender.name).toBe('Defender');
    });

    it('should handle update combatants event', () => {
        const mockCombatResponse: CombatResponse = {
            attacker: { ...EMPTY_PLAYER, name: 'New Attacker' } as Player,
            defender: { ...EMPTY_PLAYER, name: 'New Defender' } as Player,
        };
        service['updateCombatants'](mockCombatResponse);

        expect(service.attacker.name).toBe('New Attacker');
        expect(service.defender.name).toBe('New Defender');
    });

    it('should correctly show combat info', () => {
        jasmine.clock().install();
        const mockCombatInfo = 'player won';
        service.showCombatInfo(mockCombatInfo);
        expect(service.isPlayerTurn).toBeFalse();
        expect(service.combatInfo).toBe(mockCombatInfo);

        jasmine.clock().tick(COMBAT_INFO_TIMER_MS);

        expect(service.combatInfo).toBe('');
        jasmine.clock().uninstall();
    });

    it('should evade correctly', () => {
        service.isPlayerTurn = true;
        service.evade();
        expect(service['socketService'].emit).toHaveBeenCalledWith(SocketEvent.EvadeAttempt);
    });

    it('should not evade if it isnt players turn', () => {
        service.isPlayerTurn = false;
        service.evade();
        expect(service['socketService'].emit).not.toHaveBeenCalled();
    });

    it('should get kicked correctly', () => {
        service['kicked']();

        expect(service.diceRolled).toBeFalse();
        expect(service.isInCombat).toBeFalse();
        expect(service.isPlayerTurn).toBeFalse();
    });

    it('should attack correctly', () => {
        service.isPlayerTurn = true;
        service.attack();
        expect(service['socketService'].emit).toHaveBeenCalledWith(SocketEvent.AttackAttempt);
    });

    it('should attack correctly', () => {
        service.isPlayerTurn = false;
        service.attack();
        expect(service['socketService'].emit).not.toHaveBeenCalled();
    });

    it('should update Dice results correctly', () => {
        jasmine.clock().install();
        const mockAttackResults: AttackResult = { attackerRoll: 5, defenderRoll: 4 };

        service['updateDiceResults'](mockAttackResults);
        expect(service.attackerRoll).toBe(mockAttackResults.attackerRoll);
        expect(service.defenderRoll).toBe(mockAttackResults.defenderRoll);
        expect(service.diceRolled).toBeTrue();

        jasmine.clock().tick(COMBAT_INFO_TIMER_MS);
        expect(service.diceRolled).toBeFalse();

        jasmine.clock().uninstall();
    });

    it('should handle team combat error', () => {
        service = TestBed.inject(CombatService);

        const notificationServiceSpy = spyOn(service['notificationService'], 'showError');

        const teamCombatErrorCallback = socketServiceMock.on.calls.all().find((call) => call.args[0] === SocketEvent.TeamCombatError)?.args[1] as (
            data: void,
        ) => void;

        if (teamCombatErrorCallback) {
            teamCombatErrorCallback(undefined);
        }

        expect(notificationServiceSpy).toHaveBeenCalledWith({
            title: 'Combat impossible',
            errors: ['Vous ne pouvez pas attaquer un joueur de votre équipe!'],
        });
    });

    describe('combatDone', () => {
        it('should set isInCombat to false and handle undefined combatResult', () => {
            service.isInCombat = true;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            service['combatDone'](null as any);

            expect(service.isInCombat).toBeFalse();
            expect(snackBarMock.open).not.toHaveBeenCalled();
        });

        it('should show snackbar with winner message when current player wins', () => {
            service.isInCombat = true;
            const currentPlayer = { ...EMPTY_PLAYER, name: 'CurrentPlayer' } as Player;
            Object.defineProperty(playerServiceMock, 'getPlayer', { get: () => currentPlayer });

            service['combatDone']({ winner: 'CurrentPlayer' });

            expect(service.isInCombat).toBeFalse();
            expect(snackBarMock.open).toHaveBeenCalledWith('Vous avez remporter le combat!', 'Close', jasmine.any(Object));
        });

        it('should show snackbar with loser message when current player loses', () => {
            service.isInCombat = true;
            const currentPlayer = { ...EMPTY_PLAYER, name: 'CurrentPlayer' } as Player;
            Object.defineProperty(playerServiceMock, 'getPlayer', { get: () => currentPlayer });

            service['combatDone']({ winner: 'OtherPlayer' });

            expect(service.isInCombat).toBeFalse();
            expect(snackBarMock.open).toHaveBeenCalledWith('Vous avez perdu le combat!', 'Close', jasmine.any(Object));
        });

        it('should show snackbar with evaded message when current player evades', () => {
            service.isInCombat = true;
            const currentPlayer = { ...EMPTY_PLAYER, name: 'CurrentPlayer' } as Player;
            Object.defineProperty(playerServiceMock, 'getPlayer', { get: () => currentPlayer });

            service['combatDone']({ evaded: 'CurrentPlayer' });

            expect(service.isInCombat).toBeFalse();
            expect(snackBarMock.open).toHaveBeenCalledWith('Vous avez réussi a vous évader!', 'Close', jasmine.any(Object));
        });

        it('should show snackbar with enemy evaded message when opponent evades', () => {
            service.isInCombat = true;
            const currentPlayer = { ...EMPTY_PLAYER, name: 'CurrentPlayer' } as Player;
            Object.defineProperty(playerServiceMock, 'getPlayer', { get: () => currentPlayer });

            service['combatDone']({ evaded: 'OtherPlayer' });

            expect(service.isInCombat).toBeFalse();
            expect(snackBarMock.open).toHaveBeenCalledWith("Le combatant enemie s'est évadé!", 'Close', jasmine.any(Object));
        });

        it('should show custom message when provided', () => {
            service.isInCombat = true;
            const customMessage = 'Custom combat message';

            service['combatDone']({ message: customMessage });

            expect(service.isInCombat).toBeFalse();
            expect(snackBarMock.open).toHaveBeenCalledWith(customMessage, 'Close', jasmine.any(Object));
        });
    });
});
