import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ChatMessage, ChatRepository } from './chat.repository';

describe('ChatRepository', () => {
    let repository: ChatRepository;
    let logger: Logger;
    let loggerSpy: jest.SpyInstance;

    const gameSessionId = 'test-room';
    const testMessage: ChatMessage = {
        author: 'test-user',
        content: 'Hello world',
        timestamp: '12:00:00'
    };
    const MAX_HISTORY_SIZE = 100;
    const TEST_MESSAGES_COUNT = 101;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ChatRepository,
                Logger
            ],
        }).compile();

        repository = module.get<ChatRepository>(ChatRepository);
        logger = module.get<Logger>(Logger);

        loggerSpy = jest.spyOn(logger, 'log').mockImplementation(() => { /* mock implementation */ });
    });

    afterEach(() => {
        loggerSpy.mockRestore();
    });

    it('should be defined', () => {
        expect(repository).toBeDefined();
    });

    describe('addMessageToHistory', () => {
        it('should add a message to history for an existing room', () => {
            // Préparation : créer une salle
            repository.ensureRoomExists(gameSessionId);

            // Action : ajouter un message
            repository.addMessageToHistory(gameSessionId, testMessage);

            // Vérification : le message est dans l'historique
            const history = repository.getMessageHistory(gameSessionId);
            expect(history).toHaveLength(1);
            expect(history[0]).toEqual(testMessage);
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(gameSessionId));
        });

        it('should create a room and add message if room does not exist', () => {
            // Action : ajouter un message à une salle qui n'existe pas
            repository.addMessageToHistory(gameSessionId, testMessage);

            // Vérification : la salle est créée avec le message
            const history = repository.getMessageHistory(gameSessionId);
            expect(history).toHaveLength(1);
            expect(history[0]).toEqual(testMessage);
        });

        it('should limit history to 100 messages', () => {
            // Préparation : créer une salle
            repository.ensureRoomExists(gameSessionId);

            // Action : ajouter 101 messages
            for (let i = 0; i < TEST_MESSAGES_COUNT; i++) {
                repository.addMessageToHistory(gameSessionId, {
                    ...testMessage,
                    content: `Message ${i}`
                });
            }

            // Vérification : l'historique est limité à 100 messages et le premier a été supprimé
            const history = repository.getMessageHistory(gameSessionId);
            expect(history).toHaveLength(MAX_HISTORY_SIZE);
            expect(history[0].content).toBe('Message 1'); // Le premier message a été supprimé
            expect(history[99].content).toBe('Message 100'); // Le dernier message a été conservé
        });
    });

    describe('getMessageHistory', () => {
        it('should return empty array for non-existent room', () => {
            const history = repository.getMessageHistory('non-existent-room');
            expect(history).toEqual([]);
        });

        it('should return correct history for existing room', () => {
            // Préparation : créer une salle et ajouter un message
            repository.ensureRoomExists(gameSessionId);
            repository.addMessageToHistory(gameSessionId, testMessage);

            // Vérification : l'historique contient le message
            const history = repository.getMessageHistory(gameSessionId);
            expect(history).toHaveLength(1);
            expect(history[0]).toEqual(testMessage);
        });
    });

    describe('deleteRoomHistory', () => {
        it('should delete history for existing room', () => {
            // Préparation : créer une salle et ajouter un message
            repository.ensureRoomExists(gameSessionId);
            repository.addMessageToHistory(gameSessionId, testMessage);

            // Action : supprimer l'historique
            repository.deleteRoomHistory(gameSessionId);

            // Vérification : la salle n'existe plus
            expect(repository.hasRoom(gameSessionId)).toBeFalsy();
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(gameSessionId));
        });

        it('should do nothing for non-existent room', () => {
            // Action : supprimer l'historique d'une salle qui n'existe pas
            repository.deleteRoomHistory('non-existent-room');

            // Vérification : aucune erreur n'est levée
            expect(loggerSpy).not.toHaveBeenCalledWith(expect.stringContaining('non-existent-room'));
        });
    });

    describe('hasRoom', () => {
        it('should return true for existing room', () => {
            // Préparation : créer une salle
            repository.ensureRoomExists(gameSessionId);

            // Vérification : la salle existe
            expect(repository.hasRoom(gameSessionId)).toBeTruthy();
        });

        it('should return false for non-existent room', () => {
            // Vérification : la salle n'existe pas
            expect(repository.hasRoom('non-existent-room')).toBeFalsy();
        });
    });

    describe('ensureRoomExists', () => {
        it('should create room if it does not exist', () => {
            // Action : s'assurer qu'une salle existe
            repository.ensureRoomExists(gameSessionId);

            // Vérification : la salle existe
            expect(repository.hasRoom(gameSessionId)).toBeTruthy();
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(gameSessionId));
        });

        it('should do nothing if room already exists', () => {
            // Préparation : créer une salle
            repository.ensureRoomExists(gameSessionId);
            loggerSpy.mockClear();

            // Action : s'assurer que la même salle existe
            repository.ensureRoomExists(gameSessionId);

            // Vérification : aucun log supplémentaire n'est généré
            expect(loggerSpy).not.toHaveBeenCalled();
        });
    });
}); 