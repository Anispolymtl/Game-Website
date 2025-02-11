import { UploadController } from '@app-server/controllers/upload/upload.controller';
import { HttpStatus, INestApplication, Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs';
import { join } from 'path';
import * as sinon from 'sinon';
import * as request from 'supertest';

describe('UploadController', () => {
    let app: INestApplication;
    let loggerSpy: sinon.SinonSpy;
    let controller: UploadController;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [UploadController],
        }).compile();

        app = module.createNestApplication();
        await app.init();

        loggerSpy = sinon.spy(Logger, 'log');
        controller = module.get<UploadController>(UploadController);
    });

    afterEach(async () => {
        await app.close();
        loggerSpy.restore();
    });

    it('should be defined', () => {
        expect(controller).toBeDefined();
    });

    it('should upload an image successfully', async () => {
        const res = await request(app.getHttpServer())
            .post('/upload/preview')
            .attach('image', Buffer.from('dummy image content'), 'test-image.png');

        expect(res.status).toBe(HttpStatus.CREATED);
        sinon.assert.calledOnce(loggerSpy);
        sinon.assert.calledWith(loggerSpy, 'Image uploaded');

        fs.unlinkSync(join(process.cwd(), 'public', `test-image.png`));
    });
});
