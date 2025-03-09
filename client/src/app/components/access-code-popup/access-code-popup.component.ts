import { CommonModule } from '@angular/common';
import { Component, EventEmitter, OnDestroy, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PlayerService } from '@app/services/player/player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { SocketEvent } from '@common/socket-events';

@Component({
  selector: 'app-access-code-popup',
  templateUrl: './access-code-popup.component.html',
  styleUrls: ['./access-code-popup.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class AccessCodePopupComponent implements OnDestroy {
  @Output() cancelled = new EventEmitter<{ isCanceled: boolean }>();

  accessCode: string;
  errorMessage: string;

  constructor(private socketClientService: SocketClientService, private router: Router, private playerService: PlayerService) {
    this.accessCode = '';
    this.errorMessage = '';
  }

  async joinGame(): Promise<void> {
    try {
      this.errorMessage = '';

      // Must be 2 different event otherwise the setCurrentPlayer runs every time the room is updated, which we dont want.
      this.socketClientService.on(SocketEvent.roomUpdated, this.roomUpdateListener);
      this.socketClientService.on(SocketEvent.updateCurrentPlayer, this.playerUpdateListener);

      if (this.accessCode.length !== 4 || !/^[0-9]{4}$/.test(this.accessCode)) {
        this.errorMessage = 'Le code d\'accès doit être un nombre à 4 chiffres.';
        return;
      }

      // console.log('Calling joinRoom event with accessCode:', this.accessCode);
      const response = await this.socketClientService.joinRoom(this.accessCode);

      if ((this.errorMessage = response.error)) return;

    } catch (error) {
      if (error instanceof Error) {
        this.errorMessage = error.message;
      } else {
        this.errorMessage = String(error);
      }
    }
  }

  ngOnDestroy() {
    this.socketClientService.off(SocketEvent.roomUpdated, this.roomUpdateListener);
    this.socketClientService.off(SocketEvent.updateCurrentPlayer, this.playerUpdateListener);
  }

  private roomUpdateListener = (data: any) => {
    if (data && data.action === 'joined') {
      this.playerService.setPlayerList(data.playerList);
      if (this.router.url === '/home') {
        this.router.navigate(['/creation-form']);
      }
    }
  };

  private playerUpdateListener = (data: any) => {
    if (data && data.action === 'newPlayerAdded') {
      this.playerService.setCurrentPlayer(data.playerId, this.accessCode);
    }
  };


  closePopup(): void {
    this.cancelled.emit({
      isCanceled: true,
    });
  }

}