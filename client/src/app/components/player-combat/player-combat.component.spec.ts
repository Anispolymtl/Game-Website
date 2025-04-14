import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TimerComponent } from '@app/components/timer/timer.component';
import { CombatService } from '@app/services/combat/combat.service';
import { ImageService } from '@app/services/image/image.service';
import { PlayerService } from '@app/services/player/player.service';
import { PlayerCombatComponent } from './player-combat.component';

describe('PlayerCombatComponent', () => {
    let component: PlayerCombatComponent;
    let fixture: ComponentFixture<PlayerCombatComponent>;
    let combatServiceSpy: jasmine.SpyObj<CombatService>;
    let imageServiceSpy: jasmine.SpyObj<ImageService>;
    let playerServiceSpy: jasmine.SpyObj<PlayerService>;

    beforeEach(async () => {
        combatServiceSpy = jasmine.createSpyObj('CombatService', ['someMethod']);
        imageServiceSpy = jasmine.createSpyObj('ImageService', ['someMethod']);
        playerServiceSpy = jasmine.createSpyObj('PlayerService', ['getPlayer'], {
            getPlayer: { attributes: { evade: 5 } },
        });

        await TestBed.configureTestingModule({
            imports: [PlayerCombatComponent, TimerComponent],
            providers: [
                { provide: CombatService, useValue: combatServiceSpy },
                { provide: ImageService, useValue: imageServiceSpy },
                { provide: PlayerService, useValue: playerServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(PlayerCombatComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should return true if player has evade points', () => {
        expect(component.isEvade()).toBeTrue();
    });

    it('should return false if player has no evade points', () => {
        playerServiceSpy.getPlayer.attributes.evade = 0;
        expect(component.isEvade()).toBeFalse();
    });
});
