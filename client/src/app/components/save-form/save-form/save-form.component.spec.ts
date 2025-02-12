import { HttpStatusCode } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminPageService } from '@app/services/admin-page/admin-page.service';
import { BoardService } from '@app/services/board/board.service';
import { of, throwError } from 'rxjs';
import { SaveFormComponent } from './save-form.component';

describe('SaveFormComponent', () => {
    let component: SaveFormComponent;
    let fixture: ComponentFixture<SaveFormComponent>;
    let boardService: jasmine.SpyObj<BoardService>;
    let adminPageService: jasmine.SpyObj<AdminPageService>;

    beforeEach(async () => {
        const boardServiceSpy = jasmine.createSpyObj('BoardService', ['saveGameInfo', 'resetBoard', 'setGameId', 'screenshotBoard'], {
            name: 'Default Board Name',
            description: 'Default Description',
        });
        const adminPageServiceSpy = jasmine.createSpyObj('AdminPageService', [], { isSaving: false });

        await TestBed.configureTestingModule({
            imports: [SaveFormComponent],
            providers: [
                { provide: BoardService, useValue: boardServiceSpy },
                { provide: AdminPageService, useValue: adminPageServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(SaveFormComponent);
        component = fixture.componentInstance;
        boardService = TestBed.inject(BoardService) as jasmine.SpyObj<BoardService>;
        adminPageService = TestBed.inject(AdminPageService) as jasmine.SpyObj<AdminPageService>;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should save board and call setGameId and screenshotBoard on success', () => {
        adminPageService.isSaving = false;
        const mockEvent = new SubmitEvent('submit');
        const form = document.createElement('form');
        form.innerHTML = `
      <input name="name" value="Test Game">
      <input name="description" value="Test Description">
    `;
        Object.defineProperty(mockEvent, 'target', { value: form });
        boardService.saveGameInfo.and.returnValue(of({ id: 'test-id', logs: [], visibility: false }));

        component.saveBoard(mockEvent);

        expect(boardService.saveGameInfo).toHaveBeenCalledWith('Test Game', 'Test Description');
        expect(boardService.setGameId).toHaveBeenCalledWith('test-id');
        expect(boardService.screenshotBoard).toHaveBeenCalled();
    });

    it('should handle error and update logs on save failure', () => {
        adminPageService.isSaving = false;

        const mockEvent = new SubmitEvent('submit');
        const form = document.createElement('form');
        form.innerHTML = `
      <input name="name" value="Test Game">
      <input name="description" value="Test Description">
    `;
        Object.defineProperty(mockEvent, 'target', { value: form });
        const errorResponse = {
            status: HttpStatusCode.BadRequest,
            error: { logs: [{ title: 'Invalid data', errors: [] }] },
        };
        boardService.saveGameInfo.and.returnValue(throwError(errorResponse));

        component.saveBoard(mockEvent);

        expect(boardService.saveGameInfo).toHaveBeenCalledWith('Test Game', 'Test Description');
        expect(component.logs).toEqual([{ title: 'Invalid data', errors: [] }]);
        expect(adminPageService.isSaving).toBeFalse();
    });

    it('should reset board and logs', () => {
        component.resetBoard();
        expect(boardService.resetBoard).toHaveBeenCalled();
        expect(component.logs).toEqual([]);
        expect(component.name).toBe('Default Board Name');
        expect(component.description).toBe('Default Description');
    });
});
