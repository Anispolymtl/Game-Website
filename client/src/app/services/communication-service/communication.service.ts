import { Injectable } from '@angular/core';
import { Dimensions } from '@common/constants';
import { GameInfo } from '@common/interfaces';
//import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CommunicationService {

    private games: Array<GameInfo> = ([
        {
            id: 0,
            imageLink: '../../../assets/Logo.png',
            mode: 'Capture the flag',
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU PREMIER',
            descriptionText: 'Description',
            size: Dimensions.SMALL,
            board: [],
        },
        {
            id: 1,
            imageLink: '../../../assets/Logo.png',
            mode: 'Pay to win',
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU SECOND',
            descriptionText: 'AHHHHHHHHHHHHhgfhfhgfhfghgfhfhfghfghgfhfghHHH',
            size: Dimensions.MEDIUM,
            board: [],
        },
        {
            id: 2,
            imageLink: '../../../assets/Logo.png',
            mode: 'Merge yo momma',
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU DERNIER',
            descriptionText: 'AHHHHHHHHHHHHHHH',
            size: Dimensions.LARGE,
            board: [],
        },
        {
            id: 3,
            imageLink: '../../../assets/Logo.png',
            mode: 'Take your ice cream',
            modifDate: new Date(),
            visibility: true,
            name: 'TITRE MAGNIFIQUE DU PERDANT',
            descriptionText: 'AHHHHHHHHHHHHHHH',
            size: Dimensions.LARGE,
            board: [],
        },
        {
            id: 4,
            imageLink: '../../../assets/Logo.png',
            mode: 'Uninstall Sys32',
            modifDate: new Date(),
            visibility: true,
            name: "MANQUE D'INSPIRATION POUR LE TITRE",
            descriptionText: 'AHHHHHHHHHHHHHHH',
            size: Dimensions.MEDIUM,
            board: [],
        },
    ]);


    getGame(id: number) {
        const game = this.games.find(g => g.id === id);
        if (game) {
            return game;
        }
        return [];
    }

    getAllGames(): Array<GameInfo> {
        try {
            // logique serveur a ajouter, doit fetch les games avant au cas ou il y a nouveaux
            return [...this.games];
        } catch (error) {
            console.error('Error fetching all games:', error);
            return [];
        }
    }

    getVisibleGames(onlyVisibleBoards: boolean) {
        try {
            if (onlyVisibleBoards) {
                // logique serveur a ajouter
                return this.games.filter(g => g.hasOwnProperty('visibility') &&
                typeof g.visibility === 'boolean' &&
                g.visibility === true);
            } else {
                return this.games;
            }
        } catch (error) {
            console.error('Error fetching visible games:', error);
            return [];
        }
    }

    
    saveGame(game: GameInfo) {
        // logique supplémentaire de vérif? + send patch au serveur
        const newId = (this.games.length + 1);
        game.id = newId;
        this.games.push(game);
    }

  
    updateGameVisibility(id: number, visibility: boolean) {
        this.games = this.games.map(game => 
            game.id === id ? { ...game, visibility: visibility } : game );
        console.log('Service Array: Visibility changed', this.games.find(g => g.id === id));
        // send patch au serveur
    }

    deleteGame(id:number) {

        try {
            this.games = this.games.filter(g => g.id !== id);
            // logique serveur a ajouter
            return this.games;
        } catch (error) {
            console.error('Error deleting the game:', error);
            return this.games;
        }
    }


    // getBoard(id: number) {
    //
    // }
    //
    // getAllBoards(visibility: boolean) {
    //
    // }
}
