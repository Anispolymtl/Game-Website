// import { HttpStatusCode } from '@angular/common/http';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { AdminPageService } from '@app/services/admin-page/admin-page.service';
// import { BoardService } from '@app/services/board-service/board.service';
// import { Log } from '@common/interfaces';
// import { of, throwError } from 'rxjs';
// import { SaveFormComponent } from './save-form.component';

// describe('SaveFormComponent', () => {
//     let component: SaveFormComponent;
//     let fixture: ComponentFixture<SaveFormComponent>;
//     let boardService: jasmine.SpyObj<BoardService>;
//     let adminPageService: jasmine.SpyObj<AdminPageService>;

//     beforeEach(async () => {
//         const boardServiceSpy = jasmine.createSpyObj('BoardService', ['saveGameInfo', 'resetBoard']);
//         const adminPageServiceSpy = jasmine.createSpyObj('AdminPageService', ['saveGame']);

//         await TestBed.configureTestingModule({
//             imports: [SaveFormComponent],
//             providers: [
//                 { provide: BoardService, useValue: boardServiceSpy },
//                 { provide: AdminPageService, useValue: adminPageServiceSpy },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(SaveFormComponent);
//         component = fixture.componentInstance;
//         boardService = TestBed.inject(BoardService) as jasmine.SpyObj<BoardService>;
//         adminPageService = TestBed.inject(AdminPageService) as jasmine.SpyObj<AdminPageService>;

//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should save board and call saveGame on success', () => {
//         const mockEvent = new SubmitEvent('submit');
//         const form = document.createElement('form');
//         form.innerHTML = `
//             <input name="name" value="Test Game">
//             <input name="description" value="Test Description">
//         `;
//         Object.defineProperty(mockEvent, 'target', { value: form });

//         boardService.saveGameInfo.and.returnValue(of([]));

//         component.saveBoard(mockEvent);

//         expect(boardService.saveGameInfo).toHaveBeenCalledWith('Test Game', 'Test Description');
//         expect(adminPageService.saveGame).toHaveBeenCalled();
//     });

//     it('should handle error and update logs on save failure', () => {
//         const mockEvent = new SubmitEvent('submit');
//         const form = document.createElement('form');
//         form.innerHTML = `
//             <input name="name" value="Test Game">
//             <input name="description" value="Test Description">
//         `;
//         Object.defineProperty(mockEvent, 'target', { value: form });

//         const errorResponse = {
//             status: HttpStatusCode.BadRequest,
//             error: [{ title: 'Invalid data' }] as Log[],
//         };
//         boardService.saveGameInfo.and.returnValue(throwError(errorResponse));

//         component.saveBoard(mockEvent);

//         expect(boardService.saveGameInfo).toHaveBeenCalledWith('Test Game', 'Test Description');
//         expect(component.logs).toEqual(errorResponse.error);
//     });

//     it('should reset board and logs', () => {
//         component.resetBoard();
//         expect(boardService.resetBoard).toHaveBeenCalled();
//         expect(component.logs).toEqual([]);
//     });
// });
