import { ImageService } from '@app-server/image/image.service';
import { Controller, Delete, Get, Logger, LoggerService, Param, Post, Put, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiParam } from '@nestjs/swagger';
import { Response } from 'express';

@Controller('image')
export class ImageController {
    private readonly logger = new Logger(ImageController.name);
    constructor(private readonly imageService: ImageService) {}

    @ApiOperation({ summary: 'Upload an image' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
          type: 'object',
          properties: {
            file: {
              type: 'string',
              format: 'binary',
            },
          },
        },
      })
    @Post('upload')
    @UseInterceptors(FileInterceptor('file'))
    uploadImage(@UploadedFile() file : Express.Multer.File) {
        this.imageService.validateFile(file);
        return { imageUrl: `/uploads/${file.filename}`};
    }

    @ApiOperation({ summary: 'Remove an image' })
    @ApiParam({name : 'filename', description : 'file name to remove'})
    @Delete(':filename')
    removeImage(@Param('filename') filename : string) {
        try {
        this.imageService.deleteImage(filename);
        } catch (error) {
            this.logger.error(`The filename does not exist : ${filename}`, error);
        }
    }

    @ApiOperation({ summary: 'obtain an image'})
    @ApiParam({name : 'filename', description : 'file name to obtain an imaga from'})
    @Get(':filename')
    async getImage(@Param('filename') filename : string, @Res() res: Response) {
        res.sendFile(this.imageService.getImagePath(filename));
    }

    @ApiOperation({ summary: 'Override an existing image' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
      schema: {
        type: 'object',
        properties: {
          file: {
            type: 'string',
            format: 'binary',
          },
        },
      },
    })
    @Put(':filename/override')
    @UseInterceptors(FileInterceptor('file'))
    async overrideImage(@Param('filename') filename : string, @UploadedFile() file : Express.Multer.File) {
      return this.imageService.overrideImage(filename, file);
    }
}
