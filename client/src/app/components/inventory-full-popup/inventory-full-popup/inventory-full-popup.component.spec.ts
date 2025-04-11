import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InventoryTileComponent } from '@app/components/inventory-tile/inventory-tile.component';
import { ItemType } from '@common/constants';
import { InventoryFullPopupComponent } from './inventory-full-popup.component';

describe('InventoryFullPopupComponent', () => {
    let component: InventoryFullPopupComponent;
    let fixture: ComponentFixture<InventoryFullPopupComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                InventoryFullPopupComponent,
                InventoryTileComponent
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(InventoryFullPopupComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('selectItem', () => {
        it('should set rejectedItem to the selected item', () => {
            const testItem: ItemType = ItemType.FONC2;

            component.selectItem(testItem);

            expect(component.rejectedItem).toBe(testItem);
        });
    });

    describe('rejectItem', () => {
        it('should emit itemRejected event when rejectedItem is set', () => {
            const testItem: ItemType = ItemType.FONC1;
            spyOn(component.itemRejected, 'emit');

            component.selectItem(testItem);
            component.rejectItem();

            expect(component.itemRejected.emit).toHaveBeenCalledWith(testItem);
        });

        it('should not emit itemRejected event when rejectedItem is NONE', () => {
            spyOn(component.itemRejected, 'emit');

            component.selectItem(ItemType.NONE);
            component.rejectItem();

            expect(component.itemRejected.emit).not.toHaveBeenCalled();
        });
    });
});
