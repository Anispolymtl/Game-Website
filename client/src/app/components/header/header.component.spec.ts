import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { SocketEvent } from '@common/socket-events';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
    let component: HeaderComponent;
    let fixture: ComponentFixture<HeaderComponent>;
    let routerSpy: jasmine.SpyObj<Router>;
    let socketServiceSpy: jasmine.SpyObj<SocketClientService>;

    beforeEach(async () => {
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);
        socketServiceSpy = jasmine.createSpyObj('SocketClientService', ['emit']);

        await TestBed.configureTestingModule({
            imports: [HeaderComponent], // ✅ Move HeaderComponent to imports
            providers: [
                { provide: Router, useValue: routerSpy },
                { provide: SocketClientService, useValue: socketServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(HeaderComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should have the correct title', () => {
        expect(component.title).toBe('DUNGEONS OF MYSTERY');
    });

    it('should emit leaveRoom event and navigate to home on navigateToHome', async () => {
        routerSpy.navigate.and.returnValue(Promise.resolve(true));

        await component.navigateToHome();

        expect(socketServiceSpy.emit).toHaveBeenCalledWith(SocketEvent.leaveRoom);
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
    });
});
