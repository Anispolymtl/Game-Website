import { Component } from '@angular/core';
import { FormGroup, ReactiveFormsModule, FormBuilder, Validators, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-creation-form-page',
  imports: [ReactiveFormsModule, FormsModule, CommonModule],
  templateUrl: './creation-form-page.component.html',
  styleUrl: './creation-form-page.component.scss'
})
export class CreationFormPageComponent {
  characterForm: FormGroup;
  choix = '';
  selectedDiceAttribute = '';
  currentImg = 0;
  images = [
    {index: 0, link: 'https://picsum.photos/300/200?random=1', visible: true},
    {index: 1, link: 'https://picsum.photos/300/200?random=2', visible: false},
    {index: 2, link: 'https://picsum.photos/300/200?random=3', visible: false},
    {index: 3, link: 'https://picsum.photos/300/200?random=4', visible: false},
    {index: 4, link: 'https://picsum.photos/300/200?random=5', visible: false},
    {index: 5, link: 'https://picsum.photos/300/200?random=6', visible: false},
    {index: 6, link: 'https://picsum.photos/300/200?random=7', visible: false},
    {index: 7, link: 'https://picsum.photos/300/200?random=8', visible: false},
    {index: 8, link: 'https://picsum.photos/300/200?random=9', visible: false},
    {index: 9, link: 'https://picsum.photos/300/200?random=10', visible: false},
    {index: 10, link: 'https://picsum.photos/300/200?random=11', visible: false},
    {index: 11, link: 'https://picsum.photos/300/200?random=12', visible: false},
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
      selectedBonusAttribute: [''],
      selectedDiceAttribute: [''],
    });
  }

  changeImg(index: number): void{
    this.images[this.currentImg].visible = false;
    this.currentImg += index;

    if(this.currentImg > this.images.length - 1){
      this.currentImg = 0;
    }
    if(this.currentImg < 0) {
      this.currentImg = this.images.length - 1;
    }
    this.images[this.currentImg].visible = true;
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

  changeAttributeValue(attribute: string, value: number){
    if(attribute) {
      const currentValue = this.characterForm.value[attribute];
      this.characterForm.patchValue({
        [attribute]: currentValue + value
      })
    }
  }

  applyBonus(){
    const selectedAttribute = this.characterForm.get('selectedBonusAttribute')?.value;
    this.changeAttributeValue(selectedAttribute, 2);
  }

  applyDice(){
    const selectedAttribute = this.characterForm.get('selectedDiceAttribute')?.value;
    this.changeAttributeValue(selectedAttribute, 6);
    if(selectedAttribute === 'attaque'){
      this.changeAttributeValue('defense', 4);
      this.choix = 'attaque'
    } else {
      this.changeAttributeValue('attaque', 4);
      this.choix = 'defense'
    }
    console.log(this.characterForm.value['selectedDiceAttribute'])
  }
}
