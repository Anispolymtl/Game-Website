import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageService } from '@app/services/image/image.service';
import { PaintingToolService } from '@app/services/painting/painting-tool.service';
import { TILE_TYPE_DESCRIPTIONS, TILE_TYPE_TITLE } from '@common/constants';
import { TileType } from '@common/enums';
import { BehaviorSubject } from 'rxjs';
import { ToolComponent } from './tool.component';

describe('ToolComponent', () => {
    let component: ToolComponent;
    let fixture: ComponentFixture<ToolComponent>;
    let mockImageService: jasmine.SpyObj<ImageService>;
    let mockPaintingToolService: jasmine.SpyObj<PaintingToolService>;
    let toolSubject: BehaviorSubject<TileType>;

    const mockType = TileType.BASE;

    beforeEach(async () => {
        toolSubject = new BehaviorSubject<TileType>(TileType.BASE);

        mockImageService = jasmine.createSpyObj('ImageService', ['getTileImage']);
        mockPaintingToolService = jasmine.createSpyObj('PaintingToolService', ['changeTool'], {
            getToolObservable: toolSubject.asObservable(),
        });

        mockImageService.getTileImage.and.returnValue('mock-image-path');

        await TestBed.configureTestingModule({
            imports: [ToolComponent],
            providers: [
                { provide: ImageService, useValue: mockImageService },
                { provide: PaintingToolService, useValue: mockPaintingToolService },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(ToolComponent);
        component = fixture.componentInstance;
        component.type = mockType;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('initialization', () => {
        it('should set the correct image on init', () => {
            expect(mockImageService.getTileImage).toHaveBeenCalledWith(mockType);
            expect(component.image).toBe('mock-image-path');
        });

        it('should format type name correctly', () => {
            const expectedName = TileType[mockType][0] + TileType[mockType].slice(1).toLowerCase();
            expect(component.typeName()).toBe(expectedName);
        });

        it('should set initial box shadow', () => {
            expect(component.heldBoxShadow).toBe(component.defaultBoxShadow);
        });
    });

    describe('tool selection', () => {
        it('should update background color when tool is selected', () => {
            toolSubject.next(mockType);
            expect(component.backgroundColor).toBe('#583c48');
        });

        it('should update background color when different tool is selected', () => {
            toolSubject.next(TileType.DOOR);
            expect(component.backgroundColor).toBe('#6c706c');
        });
    });

    describe('mouse interactions', () => {
        it('should handle click correctly', () => {
            component.onClick();

            expect(mockPaintingToolService.changeTool).toHaveBeenCalledWith(component.type);
            expect(component.heldBoxShadow).toBe(component.defaultBoxShadow);
        });

        it('should remove box shadow on mouse down', () => {
            component.onMouseDown();
            expect(component.heldBoxShadow).toBe('none');
        });

        it('should restore box shadow on mouse leave', () => {
            component.heldBoxShadow = 'none';
            component.onMouseLeave();
            expect(component.heldBoxShadow).toBe(component.defaultBoxShadow);
        });

        it('should assign the values to the attributes on hover', () => {
            component.onHover('Test Tool');
            expect(component.tileDescription).toBe(TILE_TYPE_DESCRIPTIONS[mockType]);
            expect(component.tileTitle).toBe(TILE_TYPE_TITLE[mockType]);
        });
    });

    describe('view updates', () => {
        it('should reflect box shadow changes in template', () => {
            component.onMouseDown();
            fixture.detectChanges();

            const toolElement = fixture.nativeElement.querySelector('.tool');
            expect(toolElement.style.boxShadow).toBe('none');
        });

        it('should reflect background color changes in template', () => {
            toolSubject.next(mockType);
            fixture.detectChanges();

            const toolElement = fixture.nativeElement.querySelector('.tool');
            expect(toolElement.style.backgroundColor).toBe('rgb(88, 60, 72)');
        });
    });
});
