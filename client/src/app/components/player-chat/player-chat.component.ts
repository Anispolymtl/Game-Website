import { Component } from '@angular/core';

@Component({
    selector: 'app-player-chat',
    imports: [],
    templateUrl: './player-chat.component.html',
    styleUrl: './player-chat.component.scss',
})
export class PlayerChatComponent {
    sendMessage(): void {
        // socketService.emit('chat message', $('#m').val()); etc etc.
    }
}
