import { Injectable, Logger } from '@nestjs/common';
import * as sharp from 'sharp';
import { BoardTile, GameInfo } from '@common/interfaces';
import { ValidBoardSizes } from '@common/constants';
@Injectable()
export class PreviewService {
    private readonly logger = new Logger(PreviewService.name);
    private readonly tilePixelsAmount = 64;
    private readonly tileImagesPath = 'assets/tiles/';
    private readonly tileObjectPath = 'assets/objects/';
 
    async generatePreview(board : GameInfo): Promise<Buffer> {
        const [rows,cols] = ValidBoardSizes[board.size];
        const canvas =  this.generateBaseCanvas(rows*this.tilePixelsAmount, cols*this.tilePixelsAmount);
        const compositeLayers = await this.addTilesToImage(board);
        const finalImage = await canvas.composite(compositeLayers).png().toBuffer();
        return finalImage;
    }

        private async addTilesToImage(board: GameInfo) :  Promise<{ input: Buffer; top: number; left: number }[]> {
            const [rows,cols] = ValidBoardSizes[board.size];
            const compositeLayers = [];
            for ( let row = 0; row < rows ; row++) {
                for (let col = 0 ; col < cols; col++){
                        const tileBuffer = await this.buildTileImage(board.board[row][col]);
                        compositeLayers.push({
                            input: tileBuffer,
                            top : row * this.tilePixelsAmount,
                            left : col * this.tilePixelsAmount,
                        });
                }
            }
            return compositeLayers;
        }

        private async buildTileImage(tileType: BoardTile): Promise<Buffer>{
            const tileImagePath = `${this.tileImagesPath}${tileType.type}.png`;
            
            const tileBuffer = await sharp(tileImagePath).resize(this.tilePixelsAmount, this.tilePixelsAmount).toBuffer();
            if(tileType.item !== 0){
                const tileObjectPath = `${this.tileObjectPath}${tileType.item}.webp`;
                const tileObjectBuffer = await sharp(tileObjectPath).resize(this.tilePixelsAmount, this.tilePixelsAmount).toBuffer();
                return sharp(tileBuffer).composite([{input :tileObjectBuffer,top:0, left:0}]).png().toBuffer();
            }
            return tileBuffer;
        }

        private generateBaseCanvas(imageWidth: number, imageHeight : number) : sharp.Sharp {
            return sharp({
                create: {
                  width: imageWidth,
                  height: imageHeight,
                  channels: 4,
                  background: { r: 255, g: 255, b: 255, alpha: 1 },
                },  });
        }
}
