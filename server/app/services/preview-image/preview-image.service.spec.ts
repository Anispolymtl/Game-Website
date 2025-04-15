import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import fs from 'fs';
import { join } from 'path';
import { PreviewImageService } from './preview-image.service';

describe('PreviewImageService', () => {
    let service: PreviewImageService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [PreviewImageService],
        }).compile();

        service = module.get<PreviewImageService>(PreviewImageService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('getImagePath', () => {
        it('should return the correct file path', () => {
            const id = 'test-image';
            const expectedPath = join(process.cwd(), 'public', `${id}.png`);
            jest.spyOn(fs, 'existsSync').mockReturnValue(true);

            expect(service['getImagePath'](id)).toBe(expectedPath);
            expect(fs.existsSync).toHaveBeenCalledWith(expectedPath);
        });

        it('should log an error if file does not exist', () => {
            const id = 'non-existent';
            jest.spyOn(fs, 'existsSync').mockReturnValue(false);

            expect(() => service['getImagePath'](id)).toThrowError('L\'image n\'existe pas.');
        });
    });

    describe('deleteImage', () => {
        it('should delete the file if it exists', () => {
            const id = 'existing-image';
            const expectedPath = join(process.cwd(), 'public', `${id}.png`);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            jest.spyOn(service as any, 'getImagePath').mockReturnValue(expectedPath);
            const unlinkSpy = jest.spyOn(fs, 'unlinkSync').mockImplementation();

            service.deleteImage(id);

            expect(unlinkSpy).toHaveBeenCalledWith(expectedPath);
        });

        it('should log an error if the file does not exist', () => {
            const id = 'non-existent';
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            jest.spyOn(service as any, 'getImagePath').mockImplementation(() => {
                throw new Error('L\'image n\'existe pas.');
            });

            const loggerSpy = jest.spyOn(Logger, 'error').mockImplementation();

            service.deleteImage(id);

            expect(loggerSpy).toHaveBeenCalledWith(expect.stringContaining('Erreur lors de la suppression d\'image: Error: L\'image n\'existe pas.'));

            loggerSpy.mockRestore();
        });
    });
});
