import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import { join } from 'path';

@Injectable()
export class PreviewImageService {
    deleteImage(id: string): void {
        try {
            const imagePath = this.getImagePath(id);
            fs.unlinkSync(imagePath);
        } catch (error) {
            Logger.error(`Erreur lors de la suppression d'image: ${error}`);
        }
    }

    private getImagePath(id: string): string {
        const imagePath = join(process.cwd(), 'public', `${id}.png`);
        if (!fs.existsSync(imagePath)) {
            throw new Error('L\'image n\'existe pas.');
        }
        return imagePath;
    }
}
