import { Component } from '@angular/core';
import { FormGroup, ReactiveFormsModule, FormBuilder, Validators, FormsModule } from '@angular/forms';

@Component({
  selector: 'app-creation-form-page',
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './creation-form-page.component.html',
  styleUrl: './creation-form-page.component.scss'
})
export class CreationFormPageComponent {
  characterForm: FormGroup;
  choix = '';
  
  constructor(private fb: FormBuilder) {};

  ngOnInit(): void {
    this.characterForm = this.fb.group({
      name: ['', Validators.required],
      avatar: ['', Validators.required],
      vie: [4, Validators.required],
      rapidite: [4, Validators.required],
      attaque: [4, Validators.required],    
      defense: [4, Validators.required],
      selectedAttribute: [''],
  });
  }

  attributes = [
    {name: 'Vie', key: 'vie', description: "description de l'attribut vie"},
    {name: 'Rapidité', key: 'rapidite', description: "description de l'attribut rapidité"},
    {name: 'Attaque', key: 'attaque', description: "description de l'attribut attaque"},
    {name: 'Défense', key: 'defense', description: "description de l'attribut défense"},
  ]

  applyBonus(){
    const selectedAttribute = this.characterForm.get('selectedAttribute')?.value;
    if(selectedAttribute){
      const currentValue = this.characterForm.value[selectedAttribute];
      this.characterForm.patchValue({
        [selectedAttribute]: currentValue + 2
      })
    }
  }

  applyDice(){
    this.characterForm.patchValue({
    })
  }
}
