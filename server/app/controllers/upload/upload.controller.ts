import { PreviewImageService } from '@app-server/services/preview-image/preview-image.service';
import { Controller, Logger, Post, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { join } from 'path';

@Controller('upload')
export class ImageController {
    private readonly logger = new Logger(ImageController.name);
    constructor(private readonly imageService: PreviewImageService) {}

    @ApiOperation({ summary: 'Upload an image' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                image: {
                    type: 'string',
                    format: 'binary',
                },
            },
        },
    })
    @Post('/preview')
    @UseInterceptors(
        FileInterceptor('image', {
            storage: diskStorage({
                destination: join(process.cwd(), 'public'),
                filename: (_, file, cb) => {
                    cb(null, file.originalname);
                },
            }),
        }),
    )
    async uploadImage() {
        Logger.log('Image uploaded');
    }
}
