import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { extname, join } from 'path';
import * as fs from 'fs';

@Injectable()
export class ImageService {
    // function to verify if the file exis, et puis fuull link to file
    getImagePath(filename: string): string {
        const filePath = join(process.cwd(), filename);
        if(!fs.existsSync(filePath)) {
            throw new NotFoundException(`Image not found at: ${filePath}`);
        }
        return filePath;
    }

    deleteImage(filename: string) : void {
        fs.unlinkSync(this.getImagePath(filename));
    }
    
    validateFile(file: Express.Multer.File): void {
        const allowedExtensions = ['.png', '.jpg', '.jpeg'];
        const fileExt = extname(file.originalname).toLowerCase();
        if (!allowedExtensions.includes(fileExt)) {
        throw new BadRequestException(`Non-authorised format ${fileExt}`);
        }
    }

    async overrideImage(filename: string, file: Express.Multer.File): Promise<string> {
        this.validateFile(file);
        fs.writeFileSync(this.getImagePath(filename), file.buffer);

        return `/uploads/${filename}`;
    }
}
