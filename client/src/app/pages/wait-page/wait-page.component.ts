import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PlayerService } from '@app/services/player/player.service';
// import { ActivatedRoute } from '@angular/router';
import { WaitRoomService } from '@app/services/waitRoomService/wait-room-service.service';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-wait-page',
    imports: [CommonModule, FormsModule],
    templateUrl: './wait-page.component.html',
    styleUrls: ['./wait-page.component.scss'],
})
export class WaitPageComponent implements OnInit {
    players$ = this.roomService.getPlayers();
    messages$ = this.roomService.getMessages();
    newMessage: string = ''; // input dans le html qui est rempli par le
    accessCode: string = '';
    // private playerName: string = '';
    // private avatar: string = '';
    private playerListSubscription: Subscription;

    constructor(
        // private route: ActivatedRoute,
        private roomService: WaitRoomService,
        private playerService: PlayerService,
    ) {}

    ngOnInit(): void {
        if (!this.playerListSubscription) {
            this.playerListSubscription = this.playerService.playerList$.subscribe(() => {
                // console.log('Wait room playerList', this.playerService.getPlayerList);
            });
        }
        // this.route.queryParams.subscribe((params) => {
        //     this.playerName = params['playerName'];
        //     this.avatar = params['avatar'];
        // });
        // this.roomService.addPlayer(this.playerName, this.avatar, true);
        // this.accessCode = this.roomService.getAccessCode(); // temporaire sera genere par le socket
    }

    // la fonction devra etre adapter pour passer le format du mesage a travers le socket du socketService :
    // je ne sias pas qui devra contenir une instance du socket service , estce ce composant ou son service.
    sendMessage(): void {
        // const gmtDate = new Date();
        // const hours = String(gmtDate.getUTCHours()).padStart(2, '0');
        // const minutes = String(gmtDate.getUTCMinutes()).padStart(2, '0');
        // const seconds = String(gmtDate.getUTCSeconds()).padStart(2, '0');
        // const utcTime = `${hours}:${minutes}:${seconds}`;
        // if (this.newMessage.trim()) {
        //     const message = {
        //         user: this.playerName,
        //         text: this.newMessage.trim(),
        //         time: utcTime,
        //     };
        //    // this.roomService.addMessage(message);
        //     this.newMessage = '';
        //     this.scrollToBottom();
        // }
    }

    // addVirtualPlayer(): void {
    //     this.roomService.addVirtualPlayer();
    // }

    // private scrollToBottom(): void {
    //     setTimeout(() => {
    //         const chatMessages = document.querySelector('.chat-messages');
    //         if (chatMessages) {
    //             chatMessages.scrollTop = chatMessages.scrollHeight;
    //         }
    //     }, 0);
    // }
}
