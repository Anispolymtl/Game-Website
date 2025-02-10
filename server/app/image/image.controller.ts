import { ImageService } from '@app-server/image/image.service';
import { Controller, Logger, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { join } from 'path';

@Controller('upload')
export class ImageController {
    private readonly logger = new Logger(ImageController.name);
    constructor(private readonly imageService: ImageService) {}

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
    @Post('upload')
    @UseInterceptors(
        FileInterceptor('image', {
            storage: diskStorage({
                destination: join(__dirname, '..', '..', 'public'),
            }),
        }),
    )
    uploadImage(@UploadedFile() file: Express.Multer.File) {
        Logger.log(file.originalname);
    }
}
