import { Injectable } from '@nestjs/common';
import { RoomStateService } from '../room-state/room-state.service';
import { Player, PlayerAttributes } from '@common/interfaces';

@Injectable()
export class CombatService {
    constructor(
        private readonly roomService: RoomStateService,
    ) {}

    startCombat(roomId: string, attackerId: string, defenderId: string) {
        const roomInfo = this.roomService.getRoomInfo(roomId);

        const attacker = roomInfo.getPlayer(attackerId);
        const defender = roomInfo.getPlayer(defenderId);

        attacker.isInCombat = true;
        defender.isInCombat = true;

        this.resetAttributes(attacker.attributes, defender.attributes);

        const attackOrder = [attacker, defender].sort((att: Player, def: Player) => att.attributes.speed - def.attributes.speed);
        let currentAttacker = 0;

        // roomInfo.timer.setSecondary(() => {
        //     this.attack(attackOrder,)
        // })
    }

    private resetAttributes(attackerAttr: PlayerAttributes, defenderAttr: PlayerAttributes) {
        attackerAttr.evade = 2;
        defenderAttr.evade = 2;

        attackerAttr.health = attackerAttr.maxHealth;
        defenderAttr.health = defenderAttr.maxHealth;
    }

    private attack(attackOrder: Player[], currentAttacker) {

    }
}
