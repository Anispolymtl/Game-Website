import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvatarImage, Player } from '@common/interfaces';

@Component({
    selector: 'app-choose-avatar',
    imports: [CommonModule],
    templateUrl: './choose-avatar.component.html',
    styleUrl: './choose-avatar.component.scss',
})
export class ChooseAvatarComponent {
    @Input() images: AvatarImage[] = [];
    @Input() currentPlayer: Player;
}
