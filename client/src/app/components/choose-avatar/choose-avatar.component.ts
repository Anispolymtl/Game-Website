import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-choose-avatar',
    imports: [CommonModule],
    templateUrl: './choose-avatar.component.html',
    styleUrl: './choose-avatar.component.scss',
})
export class ChooseAvatarComponent {
    @Input() images: { link: string; visible: boolean; index: number; isTaken: boolean }[] = [];
}
