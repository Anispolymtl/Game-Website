import { Player } from "@common/interfaces";

export const minTerrainPercentage = 0.5;
export const nameTakenTitle = 'Le nom du jeux est déja pris.';
export const terrainPercentTitle = 'Plus de la moitié des tuiles doivent être des tuiles de terrain.';
export const itemOnStructureTitle = 'Les items ne peuvent être placé sur des structures.';
export const nonAccessibleTileTitle = 'Toutes les tuiles de terrain doivent être accessibles.';
export const doorPlacementTitle =
    'Les portes doivent être placé entre deux murs sur le même axe, et deux tuiles de terrain sur l\'autre. Porte invalide à :';
export const tooManyTotalItemsTitle = 'Il y a trop d\'items sur le jeux.';
export const notEnoughTotalItemsTitle = "Il n'y a pas assez d'items sur le jeux.";
export const tooManyItemsTitle = 'Il y a trop d\'items sur le jeux. Vous devez retirer l\'item au coordonnées:';
export const notEnoughStartingPos = 'Vous devez placer toutes les positions de départ.';
export const flagTitle = 'Il doit n\'y avoir qu\'un seul drapeau en mode CTF';
export const descriptionTitle = 'La description du jeux doit être entre 10 et 300 charactères.';
export const nameTitle = 'Le nom du jeux doit être entre 4 et 30 charactères.';

export const emptyPlayer: Player = {
    id: '',
    name: '',
    avatar: '',
    score: 0,
    roomId: '',
    isOrganizer: false,
    isVirtual: false,
    isReady: false,
    isPlaying: false,
    isWinner: false,
    attributes: { health: 4, attack: 4, defense: 4, speed: 4, maxHealth: 8, movement: 5, action: 4, d4: '', d6: '' }
}