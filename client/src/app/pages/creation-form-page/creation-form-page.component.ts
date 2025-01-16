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
  images = [
    {index: 0, link: 'https://picsum.photos/300/200?random=1'},
    {index: 1, link: 'https://picsum.photos/300/200?random=2'},
    {index: 2, link: 'https://picsum.photos/300/200?random=3'},
    {index: 3, link: 'https://picsum.photos/300/200?random=4'},
    {index: 4, link: 'https://picsum.photos/300/200?random=5'},
    {index: 5, link: 'https://picsum.photos/300/200?random=6'},
    {index: 6, link: 'https://picsum.photos/300/200?random=7'},
    {index: 7, link: 'https://picsum.photos/300/200?random=8'},
    {index: 8, link: 'https://picsum.photos/300/200?random=9'},
    {index: 9, link: 'https://picsum.photos/300/200?random=10'},
    {index: 10, link: 'https://picsum.photos/300/200?random=11'},
    {index: 11, link: 'https://picsum.photos/300/200?random=12'},
  ];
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

  iterateOnFormValues(){
    Object.keys(this.characterForm.controls).forEach(key =>{
      console.log('clé:', key, 'value', this.characterForm.value[key] )
    })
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
