export enum ClickType {
    UP = 0,
    DOWN = 1,
    ENTER = 2,
    DRAG = 3,
    DROP = 4,
    DRAGEND = 5,
    LEAVE = 6,
}

export enum GameMode {
    NORMAL = 'Classic',
    CTF = 'Capture The Flag',
}

export enum TileType {
    BASE = 0,
    WATER = 1,
    ICE = 2,
    OPENED_DOOR = 3,
    WALL = 4,
    DOOR = 5,
}

export enum DiceOption {
    NONE = 'None',
    ATTACK = 'Attack',
    DEFENSE = 'Defense',
}

export enum DiceSides {
    D4 = 4,
    D6 = 6,
}

export enum CombatOption {
    EVADE = 'evade',
    ATTACK = 'attack',
}

export enum GameLogEventType {
    TurnStart = 'turnStart',
    CombatStart = 'combatStart',
    CombatEnd = 'combatEnd',
    DoorAction = 'doorAction',
    DebugMode = 'debugMode',
    PlayerLeave = 'playerLeave',
    GameEnd = 'gameEnd',
    PlayerAttack = 'playerAttack',
    EscapeAttempt = 'escapeAttempt',
    PlayerMove = 'playerMove',
    PlayerJoin = 'playerJoin',
    GameStart = 'gameStart',
    TurnChange = 'turnChange',
    System = 'system',
    FlagCaptured = 'flagCaptured',
    ItemPickup = 'itemPickup',
}

export enum ItemType {
    NONE = 0,
    ATTRIBUTE1 = 1,
    ATTRIBUTE2 = 2,
    CONDITION1 = 3,
    CONDITION2 = 4,
    FUNCTION1 = 5,
    FUNCTION2 = 6,
    RANDOM = 7,
    START = 8,
    FLAG = 9,
}

export enum MouseButton {
    NONE = -1,
    LEFT = 0,
    RIGHT = 2,
}

export enum ActiveTab {
    CHAT = 'chat',
    LOG = 'log',
}

export enum ChatFilter {
    ALL = 'all', 
    PLAYER = 'player',
}

export enum MapSize {
    SMALL = 'SMALL',
    MEDIUM = 'MEDIUM',
    LARGE = 'LARGE'
}