import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
const RANDOM_CODE1 = 1000;
const RANDOM_CODE2 = 9000;

interface Player {
    id: number;
    name: string;
    avatar: string;
    isOrganizer: boolean;
}

@Component({
    selector: 'app-wait-page',
    imports: [CommonModule, RouterLink, FormsModule],
    templateUrl: './wait-page.component.html',
    styleUrls: ['./wait-page.component.scss'],
})
export class WaitPageComponent implements OnInit {
    accessCode: string;
    players: Player[] = [];
    isOrganizer: boolean = true;
    messages: { user: string; text: string; time: string }[] = []; // Tableau pour stocker les messages du chat
    newMessage: string = '';
    playerName: string = '';
    avatar: string = ''; // URL de l'avatar

    constructor(private route: ActivatedRoute) {}

    ngOnInit(): void {
        this.route.queryParams.subscribe((params) => {
            this.playerName = params['playerName'];
            this.avatar = params['avatar'];
        });
        this.loadAccessCode();
        this.addOrganizer();
    }

    loadAccessCode(): void {
        const storedAccessCode = localStorage.getItem('accessCode');
        if (storedAccessCode) {
            this.accessCode = storedAccessCode;
        } else {
            this.generateAccessCode();
        }
    }

    saveAccessCode(): void {
        localStorage.setItem('accessCode', this.accessCode);
    }

    generateAccessCode(): void {
        this.accessCode = Math.floor(RANDOM_CODE1 + Math.random() * RANDOM_CODE2).toString();
        this.saveAccessCode();
    }

    addOrganizer(): void {
        this.players.push({
            id: 1,
            name: this.playerName,
            avatar: this.avatar,
            isOrganizer: true,
        });
    }

    addVirtualPlayer(): void {
        const newPlayer = {
            id: this.players.length + 1,
            name: `Joueur Virtuel ${this.players.length}`,
            avatar: `https://picsum.photos/300/200?random=${this.players.length + 1}`,
            isOrganizer: false,
        };
        this.players.push(newPlayer);
    }

    sendMessage(): void {
        const gmtDate = new Date();
        const hours = String(gmtDate.getUTCHours()).padStart(2, '0');
        const minutes = String(gmtDate.getUTCMinutes()).padStart(2, '0');
        const seconds = String(gmtDate.getUTCSeconds()).padStart(2, '0');
        const utcTime = `${hours}:${minutes}:${seconds}`;

        if (this.newMessage.trim()) {
            const message = {
                user: this.playerName, // Remplacez par le nom de l'utilisateur actuel
                text: this.newMessage.trim(),
                time: utcTime,
            };
            this.messages.push(message);
            this.newMessage = '';
            this.scrollToBottom();
        }
    }

    scrollToBottom(): void {
        setTimeout(() => {
            const chatMessages = document.querySelector('.chat-messages');
            if (chatMessages) {
                chatMessages.scrollTop = chatMessages.scrollHeight;
            }
        }, 0);
    }
}
