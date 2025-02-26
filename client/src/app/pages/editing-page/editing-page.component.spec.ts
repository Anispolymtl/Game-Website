import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditingPageComponent } from './editing-page.component';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { BoardService } from '@app/services/board/board.service';

describe('EditingPageComponent', () => {
    let component: EditingPageComponent;
    let fixture: ComponentFixture<EditingPageComponent>;
    let boardService: jasmine.SpyObj<BoardService>;

    beforeEach(async () => {
        boardService = jasmine.createSpyObj('BoardService', [], {
            name: 'Test Board', // Utiliser un getter pour définir la valeur de `name`
        });

        await TestBed.configureTestingModule({
            imports: [EditingPageComponent],
            providers: [
                { provide: BoardService, useValue: boardService },
                provideHttpClient(),
                provideHttpClientTesting(),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(EditingPageComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});