import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { extname, join } from 'path';
import * as fs from 'fs';

@Injectable()
export class ImageService {
    // function to verify if the file exists
    getImagePath(filename: string): string {
        const filePath = join(process.cwd(), filename); // ✅ Supprime le double uploads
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
}
