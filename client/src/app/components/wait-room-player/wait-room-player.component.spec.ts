import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageService } from '@app/services/image/image.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { emptyPlayer } from '@common/constants';
import { Player } from '@common/interfaces';
import { WaitRoomPlayerComponent } from './wait-room-player.component';
import { SocketEvent } from '@common/socket-events';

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
        component.currentAvatar = 0;
        component.player = emptyPlayer;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should update avatar image', () => {
        // const getAvatarSpy = spyOn(component['imageService'], 'getAvatarImage');
        component.updateImage(mockPlayer.avatar);

        expect(component['imageService'].getAvatarImage).toHaveBeenCalledWith(mockPlayer.avatar);
    });

    it('should remove player', () => {
        // const emitSpy = spyOn(component['socketService'], 'emit');
        component.removePlayer(mockPlayer);

        expect(component['socketService'].emit).toHaveBeenCalledWith(SocketEvent.kickPlayerFromRoom, mockPlayer.id);
    });
});
