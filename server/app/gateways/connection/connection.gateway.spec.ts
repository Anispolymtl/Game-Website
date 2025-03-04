import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'dgram';
import { Server } from 'http';
import { SinonStubbedInstance, createStubInstance } from 'sinon';
import { ConnectionGateway } from './connection.gateway';
import { ConnectionService } from '@app-server/services/connection/connection/connection.service';

describe('ConnectionGateway', () => {
    let gateway: ConnectionGateway;
    let logger: SinonStubbedInstance<Logger>;
    let connection: SinonStubbedInstance<ConnectionService>;
    let socket: SinonStubbedInstance<Socket>;
    let server: SinonStubbedInstance<Server>;

    beforeEach(async () => {
        logger = createStubInstance(Logger);
        connection = createStubInstance<ConnectionService>(ConnectionService);
        socket = createStubInstance<Socket>(Socket);
        server = createStubInstance<Server>(Server);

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
