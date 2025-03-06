import { ConnectionService } from '@app-server/services/connection/connection/connection.service';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { ConnectionGateway } from './connection.gateway';

describe('ConnectionGateway', () => {
    let gateway: ConnectionGateway;
    let logger: SinonStubbedInstance<Logger>;
    let connection: SinonStubbedInstance<ConnectionService>;

    beforeEach(async () => {
        logger = createStubInstance(Logger);
        connection = createStubInstance<ConnectionService>(ConnectionService);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ConnectionGateway,
                {
                    provide: Logger,
                    useValue: logger,
                },
                {
                    provide: ConnectionService,
                    useValue: connection,
                }
            ],
        }).compile();

        gateway = module.get<ConnectionGateway>(ConnectionGateway);
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });
});
