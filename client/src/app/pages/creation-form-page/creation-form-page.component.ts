import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-creation-form-page',
  imports: [RouterLink, ReactiveFormsModule, FormsModule, CommonModule],
  templateUrl: './creation-form-page.component.html',
  styleUrl: './creation-form-page.component.scss'
})
export class CreationFormPageComponent {
  characterForm: FormGroup;
  currentImg = 0;
  images = [
    {index: 0, link: 'assets/avatar1.png', visible: true},
    {index: 1, link: 'assets/avatar2.png', visible: false},
    {index: 2, link: 'assets/avatar3.png', visible: false},
    {index: 3, link: 'assets/avatar4.png', visible: false},
    {index: 4, link: 'assets/avatar5.png', visible: false},
    {index: 5, link: 'assets/avatar6.png', visible: false},
    {index: 6, link: 'assets/avatar7.png', visible: false},
    {index: 7, link: 'assets/avatar8.png', visible: false},
    {index: 8, link: 'assets/avatar9.png', visible: false},
    {index: 9, link: 'assets/avatar10.png', visible: false},
    {index: 10, link: 'assets/avatar11.png', visible: false},
    {index: 11, link: 'assets/avatar12.png', visible: false},
    //{index: 9, link: 'https://picsum.photos/300/200?random=10', visible: false},
    //{index: 10, link: 'https://picsum.photos/300/200?random=11', visible: false},
    //{index: 11, link: 'https://picsum.photos/300/200?random=12', visible: false},
  ];
  constructor(private fb: FormBuilder, private router: Router) {};

  ngOnInit(): void {
    this.characterForm = this.fb.group({
      name: ['', Validators.required],
      avatar: [this.images[this.currentImg].link, Validators.required],
      vie: [4],
      rapidite: [4],
      attaque: [4],    
      defense: [4],
      selectedBonusAttribute: ['', Validators.required],
      selectedDiceAttribute: ['', Validators.required],
      selectedD4: [''],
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
    this.characterForm.patchValue({
      avatar: this.images[this.currentImg].link
    })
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

  onChange(){
    const selectedAttribute = this.characterForm.get('selectedBonusAttribute')?.value;
    if(selectedAttribute == 'vie'){
      this.characterForm.patchValue({'rapidite': 4});
    } else {
      this.characterForm.patchValue({'vie': 4});
    }
    this.changeAttributeValue(selectedAttribute, 2);
  }
  
  applyDice(){
    const selectedAttribute = this.characterForm.get('selectedDiceAttribute')?.value;
    if( selectedAttribute == 'attaque'){
      this.characterForm.patchValue({selectedD4: 'defense'});
    } else{
      this.characterForm.patchValue({selectedD4: 'attaque'});
    }
  }

  onConfirm(){
    if (this.characterForm.valid) {
      const playerName = this.characterForm.get('name')?.value;
      const avatar = this.characterForm.get('avatar')?.value;
      this.router.navigate(['/wait'], { queryParams: { playerName, avatar } });
    }
  }
}
