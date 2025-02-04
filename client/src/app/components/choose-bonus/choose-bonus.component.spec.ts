import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { ChooseBonusComponent } from './choose-bonus.component';

describe('ChooseBonusComponent', () => {
    let component: ChooseBonusComponent;
    let fixture: ComponentFixture<ChooseBonusComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [ChooseBonusComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(ChooseBonusComponent);
        component = fixture.componentInstance;
        component.form = new FormGroup({
            selectedBonusAttribute: new FormControl(''),
        });
        component.controlName = 'selectedBonusAttribute';
        component.att1 = 'Attaque';
        component.att2 = 'Défense';
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });
    
    it('should emit change event when onChange is called', () => {
        spyOn(component.changeEmitted, 'emit');
        component.onChange();
        expect(component.changeEmitted.emit).toHaveBeenCalled();
    })
});
