import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ITEM_TYPE_DESCRIPTIONS, ITEM_TYPE_TITLE } from '@common/constants';
import { ItemType } from '@common/enums';
import { InventoryTileComponent } from './inventory-tile.component';

describe('InventoryTileComponent', () => {
    let component: InventoryTileComponent;
    let fixture: ComponentFixture<InventoryTileComponent>;
    const mockType = ItemType.ATTRIBUTE1;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [InventoryTileComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(InventoryTileComponent);
        component = fixture.componentInstance;

        component.type = mockType;

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initiate correctly', () => {
        component.ngOnInit();

        expect(component.itemDescription).toBe(ITEM_TYPE_DESCRIPTIONS[mockType]);
        expect(component.itemTitle).toBe(ITEM_TYPE_TITLE[mockType]);
    });

    it('should handle hovering correctly', () => {
        component.onHover(mockType);

        expect(component.hoveredItemType).toBe(mockType);
        expect(component.itemDescription).toBe(ITEM_TYPE_DESCRIPTIONS[mockType]);
        expect(component.itemTitle).toBe(ITEM_TYPE_TITLE[mockType]);
    });

    it('should handle new item correctly', () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (component as any).onNewItem();

        expect(component.itemDescription).toBe(ITEM_TYPE_DESCRIPTIONS[mockType]);
        expect(component.itemTitle).toBe(ITEM_TYPE_TITLE[mockType]);
    });

    it('should handle mouse leave correctly', () => {
        component.onMouseLeave();

        expect(component.hoveredItemType).toBe(null);
    });
});
