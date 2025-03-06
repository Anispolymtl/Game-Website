import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
//import { WaitRoomService } from '@app/services/waitRoomService/wait-room-service.service';

@Component({
  selector: 'app-access-code-popup',
  templateUrl: './access-code-popup.component.html',
  styleUrls: ['./access-code-popup.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class AccessCodePopupComponent {
  @Output() close = new EventEmitter<void>();


  accessCode: string = '';
  errorMessage: string = '';

  constructor(
    private socketClientService: SocketClientService,
    private router: Router,
  ) {}

  // ngOnInit(): void {
  //   this.accessCode = thixs.waitRoomService.getAccessCode();
  // }



  joinGame(): void {
    this.errorMessage = ''; // Réinitialiser le message d'erreur

    const accessCodePattern = /^[0-9]{4}$/;
    if (!accessCodePattern.test(this.accessCode)) {
      this.errorMessage = 'Le code d\'accès doit être un nombre à 4 chiffres.';
      return;
    }

    console.log('Calling joinRoom event with accessCode:', this.accessCode);
    this.socketClientService.joinRoom(this.accessCode, (response: any) => {
      if (response.success) {
        this.socketClientService.on('roomUpdated', (data: any) => {
          console.log('Room updated event received:', data);
          if (data && data.action === 'joined') {
            this.closePopup();
            this.router.navigate([`/creation-form/${this.accessCode}`]);
          } else {
            this.errorMessage = 'Le code d\'accès n\'est pas correct.';
          }
        });
      } else {
        this.errorMessage = 'Le code d\'accès n\'est pas correct.';
      }
    });
  }

  closePopup(): void {
    this.close.emit();
    this.router.navigate(['/home']);
  }
}