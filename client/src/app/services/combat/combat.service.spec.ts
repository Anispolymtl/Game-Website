import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { COMBAT_INFO_TIMER_MS, emptyPlayer } from '@common/constants';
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

        mockPlayer = { ...emptyPlayer, attributes: { evade: 5 } } as Player;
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
        expect(service.isTurn).toBeFalse();
        expect(service.attacker).toEqual(emptyPlayer);
        expect(service.defender).toEqual(emptyPlayer);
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

    it('combat end should open snackbar', () => {
        service['combatDone']('combatDone');

        expect(snackBarMock.open).toHaveBeenCalled();
    });

    it('should handle combat started event', () => {
        const mockCombatResponse: CombatResponse = {
            attacker: { ...emptyPlayer, name: 'Attacker' } as Player,
            defender: { ...emptyPlayer, name: 'Defender' } as Player,
        };
        service['startCombat'](mockCombatResponse);

        expect(service.isInCombat).toBeTrue();
        expect(service.attacker.name).toBe('Attacker');
        expect(service.defender.name).toBe('Defender');
    });

    it('should handle update combatants event', () => {
        const mockCombatResponse: CombatResponse = {
            attacker: { ...emptyPlayer, name: 'New Attacker' } as Player,
            defender: { ...emptyPlayer, name: 'New Defender' } as Player,
        };
        service['updateCombatants'](mockCombatResponse);

        expect(service.attacker.name).toBe('New Attacker');
        expect(service.defender.name).toBe('New Defender');
    });

    it('should correctly show combat info', () => {
        jasmine.clock().install();
        const mockCombatInfo = 'player won';
        service.showCombatInfo(mockCombatInfo);
        expect(service.isTurn).toBeFalse();
        expect(service.combatInfo).toBe(mockCombatInfo);

        jasmine.clock().tick(COMBAT_INFO_TIMER_MS);

        expect(service.combatInfo).toBe('');
        jasmine.clock().uninstall();
    });

    it('should evade correctly', () => {
        service.isTurn = true;
        service.evade();
        expect(service['socketService'].emit).toHaveBeenCalledWith(SocketEvent.EvadeAttempt);
    });

    it('should not evade if it isnt players turn', () => {
        service.isTurn = false;
        service.evade();
        expect(service['socketService'].emit).not.toHaveBeenCalled();
    });

    it('should get kicked correctly', () => {
        service['kicked']();

        expect(service.diceRolled).toBeFalse();
        expect(service.isInCombat).toBeFalse();
        expect(service.isTurn).toBeFalse();
    });

    it('should attack correctly', () => {
        service.isTurn = true;
        service.attack();
        expect(service['socketService'].emit).toHaveBeenCalledWith(SocketEvent.AttackAttempt);
    });

    it('should attack correctly', () => {
        service.isTurn = false;
        service.attack();
        expect(service['socketService'].emit).not.toHaveBeenCalled();
    });

    it('should treat combatDone correctly', () => {
        const mockMessage = 'message';
        service['combatDone'](mockMessage);
        expect(service.isInCombat).toBeFalse();
        expect(snackBarMock.open).toHaveBeenCalled();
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
});
