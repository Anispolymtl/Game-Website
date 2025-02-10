import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import { join } from 'path';

@Injectable()
export class PreviewImageService {
    // function to verify if the file exis, et puis fuull link to file
    getImagePath(id: string): string {
        const imagePath = join(process.cwd(), 'public', `${id}.png`);
        if (!fs.existsSync(imagePath)) {
            Logger.error(`Image not found at: ${imagePath}`);
        }
        return imagePath;
    }

    deleteImage(id: string): void {
        try {
            const imagePath = this.getImagePath(id);
            fs.unlinkSync(imagePath);
        } catch {
            Logger.error('Error while attempting to erase image');
        }
    }
}
