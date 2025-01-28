import { Injectable } from '@angular/core';

@Injectable({
    providedIn: 'root',
})
export class PlayerService {
    private playerName: string = '';
    private avatar: string = '';
    private attributes = {
        vie: 4,
        rapidite: 4,
        attaque: 4,
        defense: 4,
    };

    setPlayer(name: string, avatar: string): void {
        this.playerName = name;
        this.avatar = avatar;
    }

    getPlayer(): { name: string; avatar: string } {
        return { name: this.playerName, avatar: this.avatar };
    }

    setAttributes(attributes: { vie: number; rapidite: number; attaque: number; defense: number }): void {
        this.attributes = attributes;
    }

    getAttributes(): { vie: number; rapidite: number; attaque: number; defense: number } {
        return this.attributes;
    }
}
