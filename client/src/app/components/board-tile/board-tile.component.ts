import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-board-tile',
    imports: [],
    templateUrl: './board-tile.component.html',
    styleUrl: './board-tile.component.scss'
})
export class BoardTileComponent {
    @Input() type: number;
    image: string;

    ngOnInit() {
        this.image = `../../../assets/tiles/${this.type}.png`;
        console.log(this.image);
    }
}
