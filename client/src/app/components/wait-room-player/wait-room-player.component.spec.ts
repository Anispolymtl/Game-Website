import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageService } from '@app/services/image/image.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { EMPTY_PLAYER } from '@common/constants';
import { Player } from '@common/interfaces';
import { SocketEvent } from '@common/socket-events';
import { WaitRoomPlayerComponent } from './wait-room-player.component';

describe('WaitRoomPlayerComponent', () => {
    let component: WaitRoomPlayerComponent;
    let fixture: ComponentFixture<WaitRoomPlayerComponent>;
    let mockImageService: jasmine.SpyObj<ImageService>;
    let mockSocketService: jasmine.SpyObj<SocketClientService>;
    const mockPlayer = { id: '1', avatar: 1 } as Partial<Player> as Player;

    beforeEach(async () => {
        mockImageService = jasmine.createSpyObj('ImageService', ['getAvatarImage']);
        mockSocketService = jasmine.createSpyObj('SocketClientService', ['emit']);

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
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).currentAvatar = 0;
        component.player = EMPTY_PLAYER;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should update avatar image', () => {
        component.updateImage(mockPlayer.avatar);

        expect(component['imageService'].getAvatarImage).toHaveBeenCalledWith(mockPlayer.avatar);
    });

    it('should remove player', () => {
        component.removePlayer(mockPlayer);

        expect(component['socketService'].emit).toHaveBeenCalledWith(SocketEvent.KickPlayerFromRoom, mockPlayer.id);
    });
});
