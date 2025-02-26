import { Injectable } from '@nestjs/common';

@Injectable()
export class ConnectionService {
    private activeRooms: string[];

    constructor() {
        this.activeRooms = [];
    }


}
