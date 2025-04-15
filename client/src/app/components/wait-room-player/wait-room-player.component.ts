import { Component, inject, Input } from '@angular/core';
import { ImageService } from '@app/services/image/image.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { EMPTY_PLAYER } from '@common/constants';
import { Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';

@Component({
    selector: 'app-wait-room-player',
    imports: [],
    templateUrl: './wait-room-player.component.html',
    styleUrl: './wait-room-player.component.scss',
})
export class WaitRoomPlayerComponent {
    @Input() player: Player = EMPTY_PLAYER;
    @Input() isOrganizer: boolean = false;
    @Input() isCurrentPlayer: boolean = false;

    private currentAvatar: number;

    private readonly imageService: ImageService;
    private readonly socketService: SocketClientService;

    constructor() {
        this.currentAvatar = 0;
        this.imageService = inject(ImageService);
        this.socketService = inject(SocketClientService);
    }

    updateImage(newAvatar: number | undefined): string {
        if (newAvatar !== undefined) this.currentAvatar = newAvatar;
        return this.imageService.getAvatarImage(this.currentAvatar);
    }

    removePlayer(player: Player): void {
        this.socketService.emit(SocketEvent.KickPlayerFromRoom, player.id);
    }
}
