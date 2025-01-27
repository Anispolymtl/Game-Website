import { Injectable, Inject } from '@angular/core';
//import { Dimensions } from '@common/constants';
//import { GameInfo } from '@common/interfaces';
import { CommunicationService } from '@app/services/communication-service/communication.service';

@Injectable({
  providedIn: 'root'
})
export class GamesService {

  commService = Inject(CommunicationService);

  constructor() { };

}
