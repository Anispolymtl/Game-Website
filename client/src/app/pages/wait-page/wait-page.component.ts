import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
// import { WaitRoomService } from '@app/services/waitRoomService/wait-room-service.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { Player } from '@common/interfaces'
import { SocketEvent } from '@common/socket-events';
const RANDOM_CODE1 = 1000;
const RANDOM_CODE2 = 9000;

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
    private readonly socketService: SocketClientService;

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
        this.socketService = inject(SocketClientService);
        this.configureSockets();
    }

    // constructor(
    //     private route: ActivatedRoute,
    //     private roomService: WaitRoomService,
    // ) {}
    // constructor ( private route : ActivatedRoute,private socket : SocketService, private roomService : WaitRoomService ){}
    ngOnInit(): void {
        this.route.queryParams.subscribe((params) => {
            this.playerName = params['playerName'];
            this.avatar = params['avatar'];
        });
        this.loadAccessCode();
        this.addOrganizer();
    }

    configureSockets(): void {
        this.socketService.on(SocketEvent.updatePlayers, (playerList: Player[] | undefined) => { this.players = playerList ? playerList : this.players });
    }

    lockRoom(): void {
        if(this.players.length >= this.minPlayers){
            this.isRoomLocked = true;
        }
    }

    unlockRoom(): void {
        if(this.players.length < this.maxPlayers){
            this.isRoomLocked = false;
        }
    }

    startGame(): void {
        console.log('starting the game!')
    }
    removePlayer(playerId: string | undefined): void {
        console.log('player %d removed', playerId)
        this.players = this.players.filter(player => player.id !== playerId)
        this.socketService.emit(SocketEvent.leaveRoom, 4, (response) => {
        console.log(response); // response is the message if there is one
    });
    
    }

    addVirtualPlayer(): void {
        if(this.isRoomLocked) return
        const newPlayer = {
            name: `Joueur Virtuel ${this.id}`,
            avatar: `https://picsum.photos/300/200?random=${this.players.length + 2}`,
            isOrganizer: false,
            isReady: false, //revoir attributs de joueur virtuel
            isPlaying: false,
            isWinner: false,
            attributes: {   attack: 4,
                defense: 4,
                speed: 4,
                health: 4,
                maxHealth: 4,
                movement: 4,
                action: 4,
                d4: 'Attack' as 'Attack',
                d6: 'Defense' as 'Defense'},
            score: 0,
            isVirtual: true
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
            // this.roomService.addMessage(message);
            this.messages.push(message);
            this.newMessage = '';
            this.scrollToBottom();
        }
    }

    private saveAccessCode(): void {
        localStorage.setItem('accessCode', this.accessCode);
    }

    private generateAccessCode(): void {
        this.accessCode = Math.floor(RANDOM_CODE1 + Math.random() * RANDOM_CODE2).toString();
        this.saveAccessCode();
    }

    private addOrganizer(): void {
        this.players.push({
            // id: 1, get id from organizer
            name: this.playerName,
            avatar: this.avatar,
            isOrganizer: true,
            isReady: false, //revoir attributs de joueur organisateur
            isPlaying: false,
            isWinner: false,
            attributes: {   attack: 4,
                defense: 4,
                speed: 4,
                health: 4,
                maxHealth: 4,
                movement: 4,
                action: 4,
                d4: 'Attack' as 'Attack',
                d6: 'Defense' as 'Defense'},
            score: 0,
            isVirtual: true
        });
    }

    // addVirtualPlayer(): void {
    //     this.roomService.addVirtualPlayer();
    // }

    private scrollToBottom(): void {
        setTimeout(() => {
            const chatMessages = document.querySelector('.chat-messages');
            if (chatMessages) {
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
        }, 0);
    }
    private loadAccessCode(): void {
        const storedAccessCode = localStorage.getItem('accessCode');
        if (storedAccessCode) {
            this.accessCode = storedAccessCode;
        } else {
            this.generateAccessCode();
        }
    }

}
