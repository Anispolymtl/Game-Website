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
        // eslint-disable-next-line @typescript-eslint/no-empty-function
        loggerSpy = jest.spyOn(logger, 'log').mockImplementation(() => {});
    });

    afterEach(() => {
        loggerSpy.mockRestore();
    });

    it('should be defined', () => {
        expect(repository).toBeDefined();
    });

    describe('addMessageToHistory', () => {
        it('should add a message to history for an existing room', () => {
            repository.ensureRoomExists(gameSessionId);

            repository.addMessageToHistory(gameSessionId, testMessage);

            const history = repository.getMessageHistory(gameSessionId);
            expect(history).toHaveLength(1);
            expect(history[0]).toEqual(testMessage);
            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(gameSessionId));
        });

        it('should create a room and add message if room does not exist', () => {
            repository.addMessageToHistory(gameSessionId, testMessage);

            const history = repository.getMessageHistory(gameSessionId);
            expect(history).toHaveLength(1);
            expect(history[0]).toEqual(testMessage);
        });

        it('should limit history to 100 messages', () => {
            repository.ensureRoomExists(gameSessionId);

            for (let i = 0; i < TEST_MESSAGES_COUNT; i++) {
                repository.addMessageToHistory(gameSessionId, {
                    ...testMessage,
                    content: `Message ${i}`
                });
            }

            const history = repository.getMessageHistory(gameSessionId);
            expect(history).toHaveLength(MAX_HISTORY_SIZE);
            expect(history[0].content).toBe('Message 1');
            expect(history[99].content).toBe('Message 100');
        });
    });

    describe('getMessageHistory', () => {
        it('should return empty array for non-existent room', () => {
            const history = repository.getMessageHistory('non-existent-room');
            expect(history).toEqual([]);
        });

        it('should return correct history for existing room', () => {
            repository.ensureRoomExists(gameSessionId);
            repository.addMessageToHistory(gameSessionId, testMessage);

            const history = repository.getMessageHistory(gameSessionId);
            expect(history).toHaveLength(1);
            expect(history[0]).toEqual(testMessage);
        });
    });

    describe('deleteRoomHistory', () => {
        it('should delete history for existing room', () => {
            repository.ensureRoomExists(gameSessionId);
            repository.addMessageToHistory(gameSessionId, testMessage);

            repository.deleteRoomHistory(gameSessionId);

            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(gameSessionId));
        });

        it('should do nothing for non-existent room', () => {
            repository.deleteRoomHistory('non-existent-room');

            expect(loggerSpy).not.toHaveBeenCalledWith(expect.stringContaining('non-existent-room'));
        });
    });

    describe('ensureRoomExists', () => {
        it('should create room if it does not exist', () => {
            repository.ensureRoomExists(gameSessionId);

            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining(gameSessionId));
        });

        it('should do nothing if room already exists', () => {
            repository.ensureRoomExists(gameSessionId);
            loggerSpy.mockClear();

            repository.ensureRoomExists(gameSessionId);

            expect(loggerSpy).not.toHaveBeenCalled();
        });
    });
}); 