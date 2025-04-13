import { GameSize, Player } from "@common/interfaces";
import { environment } from "../client/src/environments/environment";
import { DiceOption, ItemType, TileType } from "./enums";

export const BOARD_VISUAL_HEIGHT = '45em';
export const BOARD_VISUAL_WIDTH = '45em';

export const ITEM_TILE_HEIGHT = '3em';
export const ITEM_TILE_WIDTH = '3em';

export const MAX_DESCRIPTION_CHARACTERS = 300;
export const MIN_DESCRIPTION_CHARACTERS = 10;

export const MAX_NAME_CHARACTERS = 30;
export const MIN_NAME_CHARACTERS = 4;

export const MAX_LENGTH_NAME = 15;
export const MIN_LENGTH_NAME = 1;
export const END_OF_COMBAT_MESSAGE_TIMER_MS = 3000;

export const MAX_ROOM_CHARACTERS = 4;
export const MAX_ROOM_NUMBER = 9999;

export const COMBAT_INFO_TIMER_MS = 3000;
export const ACCESS_CODE_LENGTH = 4;

export const SERVER_URL = environment.production ? 'http://ec2-99-79-59-173.ca-central-1.compute.amazonaws.com:3000' : 'http://localhost:3000';

export const API_URL = `${SERVER_URL}/api/game-info`;
export const API_IMAGE_URL = `${SERVER_URL}/api/public`;
export const API_URL_TEMP = `${SERVER_URL}/api/upload`;

export const SECONDS_PER_MINUTE = 60;
//export const TIMER_30_SECONDS = 30;

export const CLOSE_POPUP_DELAY = 8000;
export const CLOSE_POPUP_DELAY_TURN = 3000;
export const VALIDATION_ERROR_DELAY = 2000;
export const SERVER_TIMEOUT_DELAY = 5000;
export const KICK_REDIRECT_DELAY = 2000;

export const MAX_ROOM_PLAYERS = 6;
export const MIN_ROOM_PLAYERS = 2;

export const DEFAULT_ATTRIBUTE_VALUE = 4;
export const BONUS_ATTRIBUTE_VALUE = 6;
export const DEFAULT_IMAGE_INDEX = 0;

export const DEFAULT_VIRTUAL_ID = 1;
export const WINNING_SCORE = 3;



export const TILE_TYPE_DESCRIPTIONS: Record<TileType, string> = {
    0: 'Les joueurs se déplacent normalement sur cette tuile. Coute 1 point de mouvement.',
    1: 'Les joueurs se déplace plus lentement sur cette tuile. Coute 2 points de mouvement.',
    2: 'Les joueurs sur cette tuile on -2 d\'attaque et de défense. Ne coute pas de points de mouvement.',
    3: 'Les joueurs peuvent passer a travers cette tuile. Coute 1 point de mouvement.',
    4: 'Les joueurs ne peuvent pas passer a travers cette tuile.',
    5: 'Les joueurs ne peuvent passer a travers cette tuile qu\'après l\'avoir ouverte. Coute 1 point de mouvement pour l\'ouvrir.',
}

export const TILE_TYPE_TITLE: Record<TileType, string> = {
    0: 'Tuile de Base',
    1: 'Tuile d\'Eau',
    2: 'Tuile de Glace',
    3: 'Porte ouverte',
    4: 'Mur',
    5: 'Porte fermée',
}



export const ITEM_TYPE_DESCRIPTIONS: Record<ItemType, string> = {
    0: 'Vous ne posséder pas d\'item dans cet inventaire pour le moment.',
    1: 'Donne +1 de dégâts et +1 de mouvement',
    2: 'Donne +2 de défense et -1 de mouvement.',
    3: 'Donne +2 de dégat si le joueur est l\'attaquant.',
    4: 'Donne +2 de défense si le joueur est attaqué.',
    5: 'Ouvrir ou fermer une porte ne coute pas de point d\'action.',
    6: 'Annule les effets négatifs de la glace.',
    7: 'Place un item aléatoire sur la tuile.',
    8: 'Place un point de départ de joueur sur la tuile.',
    9: 'Place un drapeau à capturé sur la tuile.',
}

export const ITEM_TYPE_TITLE: Record<ItemType, string> = {
    0: 'Aucun item',
    1: 'Épée',
    2: 'Bouclier',
    3: 'Coeur d\'opale noire',
    4: 'Bombe de poussière',
    5: 'Sac du serrurier',
    6: 'Sac du frigoriste',
    7: 'Random',
    8: 'Start',
    9: 'Flag',
}

export const GAMEPLAY_ITEMS = [
    ItemType.ATTRIBUTE1,
    ItemType.ATTRIBUTE2,
    ItemType.CONDITION1,
    ItemType.CONDITION2,
    ItemType.FUNCTION1,
    ItemType.FUNCTION2,
    ItemType.RANDOM,
];

export const TERRAIN_TILES = [
    TileType.BASE,
    TileType.WATER,
    TileType.ICE,
];

export const DOOR_TILES = [
    TileType.DOOR,
    TileType.OPENED_DOOR,
];


export const ValidBoardSizes = {
    SMALL: [10, 10],
    MEDIUM: [15, 15],
    LARGE: [20, 20],
} as const;

export type BoardSizeKey = keyof typeof ValidBoardSizes;

export const GameSizeConfig: Record<BoardSizeKey, GameSize> = {
    SMALL: { size: [10, 10], maxItems: 2, maxPlayers: 2 },
    MEDIUM: { size: [15, 15], maxItems: 4, maxPlayers: 4 },
    LARGE: { size: [20, 20], maxItems: 6, maxPlayers: 6 },
} as const;

export const emptyPlayer: Player = {
    id: '',
    name: '',
    score: 0,
    roomId: '',
    isActive: true,
    isOrganizer: false,
    isVirtual: false,
    isReady: false,
    isPlaying: false,
    isWinner: false,
    attributes: { health: 4, attack: 4, defense: 4, speed: 4, maxHealth: 6, movement: 0, action: 0, evade: 2, d4: DiceOption.NONE, d6: DiceOption.NONE },
    inventory: [],
}

export const initialImages = [
    { index: 0, link: 'assets/avatars/0.png', visible: true, isTaken: false, ownerId: '' },
    { index: 1, link: 'assets/avatars/1.png', visible: false, isTaken: false, ownerId: '' },
    { index: 2, link: 'assets/avatars/2.png', visible: false, isTaken: false, ownerId: '' },
    { index: 3, link: 'assets/avatars/3.png', visible: false, isTaken: false, ownerId: '' },
    { index: 4, link: 'assets/avatars/4.png', visible: false, isTaken: false, ownerId: '' },
    { index: 5, link: 'assets/avatars/5.png', visible: false, isTaken: false, ownerId: '' },
    { index: 6, link: 'assets/avatars/6.png', visible: false, isTaken: false, ownerId: '' },
    { index: 7, link: 'assets/avatars/7.png', visible: false, isTaken: false, ownerId: '' },
    { index: 8, link: 'assets/avatars/8.png', visible: false, isTaken: false, ownerId: '' },
    { index: 9, link: 'assets/avatars/9.png', visible: false, isTaken: false, ownerId: '' },
    { index: 10, link: 'assets/avatars/10.png', visible: false, isTaken: false, ownerId: '' },
    { index: 11, link: 'assets/avatars/11.png', visible: false, isTaken: false, ownerId: '' },
];

export const initialAttributes = [
    { name: 'vie', key: 'vie', description: "description de l'attribut vie" },
    { name: 'rapidite', key: 'rapidite', description: "description de l'attribut rapidité" },
    { name: 'attaque', key: 'attaque', description: "description de l'attribut attaque" },
    { name: 'defense', key: 'defense', description: "description de l'attribut défense" },
];
