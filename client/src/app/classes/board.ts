import { TILE_TYPE } from "src/constants";

export class Board {
    name: string;
    size: [x: number, y: number];
    readonly validSizes = [[10, 10], [15, 15], [20, 20]];
    private board: TILE_TYPE[][];

    constructor(name: string, size: [x: number, y: number]) {
        this.name = name;
        this.size = [...size] as [number, number];
        this.initializeBoard(this.size);
    }

    initializeBoard(size: [x: number, y: number]) {
        let [x, y] = size;
        if (this.validSizes.some(([validX, validY]) => validX === x && validY === y))
            this.board = Array.from({ length: x }, () => Array(y).fill(TILE_TYPE.BASE));
        else
            console.log("Taille de plateau invalide");
    }

    updateBoard(x: number, y: number, type: TILE_TYPE) {
        this.board[x][y] = type;
    }

    get getBoard(): TILE_TYPE[][] {
        return this.board.map(row => [...row]);
    }
}