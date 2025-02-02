import { Injectable } from '@angular/core';
import { Dimensions } from '@common/constants';
import { GameInfo } from '@common/interfaces';
import { BehaviorSubject, Observable, throwError } from 'rxjs';


// METTRE NOS TYPES DE RETOUR PARTOUT!!


@Injectable({
    providedIn: 'root',
})
export class CommunicationService {

    private serverGames: GameInfo[] = ([
        {
            id: 0,
            imageLink: '../../../assets/logo.png',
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
            imageLink: '../../../assets/logo.png',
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
            imageLink: '../../../assets/logo.png',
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
            imageLink: '../../../assets/logo.png',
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
            imageLink: '../../../assets/logo.png',
            mode: 'Uninstall Sys32',
            modifDate: new Date(),
            visibility: true,
            name: "MANQUE D'INSPIRATION POUR LE TITRE",
            descriptionText: 'AHHHHHHHHHHHHHHH',
            size: Dimensions.MEDIUM,
            board: [],
        },
    ])

    private games = new BehaviorSubject<GameInfo[]> ([]);

    public games$ = this.games.asObservable();

    constructor() {
        // fetch server games ici quand il sera setup; syntax async/await.
        this.games.next(this.serverGames);
    }

    getGame(id: number): Observable<GameInfo[]> {
        try {

            const games = this.games.value;
            const game = games.filter(g => g.id === id);
            if (game) {
                 return this.games$;
            }
            return throwError(() => new Error(`Game with id ${id} not found`));

        } catch (error) {
            console.error('Error fetching the game with specified id:', error);
            return throwError(() => new Error(`Error fetching game with id ${id}`));
        }
    }

    getAllGames(): Observable<GameInfo[]> {
        try {

            // logique serveur a ajouter, doit fetch les games avant au cas ou il y a nouveaux
            return this.games$;

        } catch (error) {
            console.error('Error fetching all games:', error);
            return throwError(() => new Error(`Error in fecthing the games array.`));
        }
    }

    getVisibleGames(onlyVisibleBoards: boolean) {
        // try {
        //     if (onlyVisibleBoards) {
        //         // logique serveur a ajouter
        //         return this.games.filter(g => g.hasOwnProperty('visibility') &&
        //         typeof g.visibility === 'boolean' &&
        //         g.visibility === true);
        //     } else {
        //         return this.games;
        //     }
        // } catch (error) {
        //     console.error('Error fetching visible games:', error);
        //     return [];
        // }
    }

    
    saveGame(game: GameInfo) {
        // logique supplémentaire de vérif? + send patch au serveur
        // const newId = (this.games.length + 1);
        // game.id = newId;
        // this.games.push(game);
        // Ajouter un signal qui va envoyer une notif a admin page d'update son array?
    }

  
    updateGameVisibility(id: number, visibility: boolean): void {
        try {

            const gameBoards = this.games.value;
            const updatedBoards = gameBoards.map(game => game.id === id ? { ...game, visibility: visibility } : game );
            this.games.next(updatedBoards);

            console.log('Service: Visibility changed', updatedBoards.find(g => g.id === id));
            // send patch au serveur

        } catch (error) {
            console.error('Error updating game visibility:', error);
        }
    }

    deleteGame(id:number): void {
        try {

            const gameBoards = this.games.value;
            const updatedBoards = gameBoards.filter(g => g.id !== id);
            this.games.next(updatedBoards);
            // logique serveur a ajouter
            console.log('Service: Game Deleted', updatedBoards.find(g => g.id === id));
            
        } catch (error) {
            console.error('Error deleting the game:', error);
        }
    }

}
