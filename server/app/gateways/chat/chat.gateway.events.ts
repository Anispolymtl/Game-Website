export enum ChatEvents {
    Validate = 'validate',
    ValidateACK = 'validateWithAck',
    BroadcastAll = 'broadcastAll',
    JoinRoom = 'joinRoom',
    RoomMessage = 'roomMessage',

    WordValidated = 'wordValidated',
    MassMessage = 'massMessage',
    Hello = 'hello',
    Clock = 'clock',

    // Événements pour le système de clavardage
    JoinGameRoom = 'joinGameRoom',
    LeaveGameRoom = 'leaveGameRoom',
    ChatMessage = 'chatMessage',
    NewMessage = 'newMessage',
}