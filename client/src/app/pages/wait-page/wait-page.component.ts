import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { WaitRoomService } from '@app/services/waitRoomService/wait-room-service.service';

@Component({
    selector: 'app-wait-page',
    imports: [CommonModule, FormsModule],
    templateUrl: './wait-page.component.html',
    styleUrls: ['./wait-page.component.scss'],
})
export class WaitPageComponent implements OnInit {
    accessCode: string;
    players: Player[];
    isOrganizer: boolean;
    messages: { user: string; text: string; time: string }[];
    newMessage: string;
    playerName: string;
    avatar: string;
    isRoomLocked: boolean;
    minPlayers: number;
    maxPlayers: number;
    id: number;

    constructor(private route: ActivatedRoute) {
        this.players = [];
        this.isOrganizer = true;
        this.messages = [];
        this.newMessage = '';
        this.playerName = '';
        this.avatar = '';
        this.isRoomLocked = false;
        this.minPlayers = 2; // MIN PLAYERS
        this.maxPlayers = 10; // MAX PLAYERS
        this.id = 1;
    }

    constructor(
        private route: ActivatedRoute,
        private roomService: WaitRoomService,
    ) {}
    // constructor ( private route : ActivatedRoute,private socket : SocketService, private roomService : WaitRoomService ){}
    ngOnInit(): void {
        this.route.queryParams.subscribe((params) => {
            this.playerName = params['playerName'];
            this.avatar = params['avatar'];
        });
        this.loadAccessCode();
        this.addOrganizer();
    }

    lockRoom(): void{
        if(this.players.length >= this.minPlayers){
            this.isRoomLocked = true;
        }
    }

    unlockRoom(): void{
        if(this.players.length < this.maxPlayers){
            this.isRoomLocked = false;
        }
    }

    startGame(): void{
        console.log('starting the game!')
    }
    removePlayer(playerId: number): void{
        console.log('player %d removed', playerId)
        this.players = this.players.filter(player => player.id !== playerId)
    }

    addVirtualPlayer(): void {
        if(this.isRoomLocked) return
        const newPlayer = {
            id: this.id += 1,
            name: `Joueur Virtuel ${this.id}`,
            avatar: `https://picsum.photos/300/200?random=${this.players.length + 2}`,
            isOrganizer: false,
        };
        this.players.push(newPlayer);
        if(this.players.length >= this.maxPlayers) this.lockRoom();
    }

    // la fonction devra etre adapter pour passer le format du mesage a travers le socket du socketService :
    // je ne sias pas qui devra contenir une instance du socket service , estce ce composant ou son service.
    sendMessage(): void {
        const gmtDate = new Date();
        const hours = String(gmtDate.getUTCHours()).padStart(2, '0');
        const minutes = String(gmtDate.getUTCMinutes()).padStart(2, '0');
        const seconds = String(gmtDate.getUTCSeconds()).padStart(2, '0');
        const utcTime = `${hours}:${minutes}:${seconds}`;
        if (this.newMessage.trim()) {
            const message = {
                user: this.playerName,
                text: this.newMessage.trim(),
                time: utcTime,
            };
            this.roomService.addMessage(message);
            this.newMessage = '';
            this.scrollToBottom();
        }
    }

    addVirtualPlayer(): void {
        this.roomService.addVirtualPlayer();
    }

    private scrollToBottom(): void {
        setTimeout(() => {
            const chatMessages = document.querySelector('.chat-messages');
            if (chatMessages) {
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
        }, 0);
    }
}
