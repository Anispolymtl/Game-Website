export enum SocketEvent {
    joinRoom = 'join-room',
    leaveRoom = 'leave-room',
    avatarSelected = 'avatar-selected',
    gameCreated = 'gameCreated',
    roomUpdated = 'roomUpdated',
    updatePlayersList = 'updatedPlayersList',
    updateCurrentPlayer = 'currentPlayerUpdate',
    validateCurrentPlayer = 'validateCurrentPlayer',
    toggleRoomLock = 'togglingRoomLock',
    roomLocked = 'roomHasBeenLocked',
    roomUnlocked = 'roomHasBeenUnlocked',

}