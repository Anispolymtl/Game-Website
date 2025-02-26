import { Test, TestingModule } from '@nestjs/testing';
import { ConnexionGateway } from './connection.gateway';

describe('ConnexionGateway', () => {
    let gateway: ConnexionGateway;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [ConnexionGateway],
        }).compile();

        gateway = module.get<ConnexionGateway>(ConnexionGateway);
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });
});
