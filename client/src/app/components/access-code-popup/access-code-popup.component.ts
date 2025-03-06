import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';

@Component({
  selector: 'app-access-code-popup',
  templateUrl: './access-code-popup.component.html',
  styleUrls: ['./access-code-popup.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class AccessCodePopupComponent {
  @Output() cancelled = new EventEmitter<{ isCanceled: boolean }>();

  accessCode: string;
  errorMessage: string;

  constructor(private socketClientService: SocketClientService, private router: Router) {
    this.accessCode = '';
    this.errorMessage = '';
  }

  async joinGame(): Promise<void> {
    try {
      this.errorMessage = '';

      this.socketClientService.on('roomUpdated', (data: any) => {
        if (data && data.action === 'joined') {
          this.router.navigate([`/wait/${this.accessCode}`]);
        }
      });

      if (this.accessCode.length !== 4 || !/^[0-9]{4}$/.test(this.accessCode)) {
        this.errorMessage = 'Le code d\'accès doit être un nombre à 4 chiffres.';
        return;
      }
  
      console.log('Calling joinRoom event with accessCode:', this.accessCode);
      await this.socketClientService.joinRoom(this.accessCode);
  
      if ((this.errorMessage = this.socketClientService.getErrorMessage)) return;

    } catch (error) {
      if (error instanceof Error) {
        this.errorMessage = error.message;
      } else {
        this.errorMessage = String(error);
      }
    }
  }

  closePopup(): void {
    this.cancelled.emit({
      isCanceled: true,
    });
  }

}