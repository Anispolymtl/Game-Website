export enum SocketEvent {
    nextTurn = 'next-turn',
    beginTurn = 'begin-turn',
    timerUpdate = 'timer-update',
    joinRoom = 'join-room',
    playerJoined = 'player-joined',
    movePlayer = 'move-player',
    sendValidMoves = 'send-valid-moves',
    startGame = 'start-game',
}