import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageService } from '@app/services/image/image.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { emptyPlayer } from '@common/constants';
import { WaitRoomPlayerComponent } from './wait-room-player.component';

describe('WaitRoomPlayerComponent', () => {
    let component: WaitRoomPlayerComponent;
    let fixture: ComponentFixture<WaitRoomPlayerComponent>;
    let mockImageService: jasmine.SpyObj<ImageService>;
    let mockSocketService: jasmine.SpyObj<SocketClientService>;

    beforeEach(async () => {
        mockImageService = jasmine.createSpyObj('ImageService', ['getAvatarImage']);
        mockSocketService = jasmine.createSpyObj('SocketClientService', ['']);

        await TestBed.configureTestingModule({
            imports: [WaitRoomPlayerComponent],
            providers: [
                { provide: ImageService, useValue: mockImageService },
                { provide: SocketClientService, useValue: mockSocketService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(WaitRoomPlayerComponent);
        component = fixture.componentInstance;
        component.isOrganizer = false;
        component.currentAvatar = 0;
        component.player = emptyPlayer;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
});
