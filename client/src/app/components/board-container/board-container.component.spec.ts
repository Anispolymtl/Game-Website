import { HttpClient, HttpHandler } from '@angular/common/http';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardComponent } from '@app/components/board/board.component';
import { ItemsContainerComponent } from '@app/components/items-container/items-container.component';
import { BoardContainerComponent } from './board-container.component';

@Component({
    selector: 'app-items-container',
    standalone: true,
    template: '',
})
class MockItemsContainerComponent {}

@Component({
    selector: 'app-board',
    standalone: true,
    template: '',
})
class MockBoardComponent {}

describe('BoardContainerComponent', () => {
    let component: BoardContainerComponent;
    let fixture: ComponentFixture<BoardContainerComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [BoardContainerComponent, ItemsContainerComponent, BoardComponent],
            providers: [HttpClient, HttpHandler],
        }).compileComponents();

        TestBed.overrideComponent(BoardContainerComponent, {
            add: { imports: [MockItemsContainerComponent] },
            remove: { imports: [ItemsContainerComponent] },
        });
        TestBed.overrideComponent(BoardContainerComponent, {
            add: { imports: [MockBoardComponent] },
            remove: { imports: [BoardComponent] },
        });

        fixture = TestBed.createComponent(BoardContainerComponent);
        component = fixture.componentInstance;

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
