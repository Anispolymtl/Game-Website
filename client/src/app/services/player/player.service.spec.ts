// import { TestBed } from '@angular/core/testing';
// import { PlayerService } from '@app/services/player/player.service';

// describe('PlayerService', () => {
//     let service: PlayerService;

//     beforeEach(() => {
//         TestBed.configureTestingModule({});
//         service = TestBed.inject(PlayerService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should set and get player', () => {
//         const playerName = 'Test Player';
//         const avatar = 'test-avatar.png';
//         service.setPlayer(playerName, avatar);
//         expect(service.playerName).toBe(playerName);
//         expect(service.avatar).toBe(avatar);
//     });

//     it('should set and get attributes', () => {
//         const attributes = {
//             vie: 5,
//             rapidite: 6,
//             attaque: 7,
//             defense: 8,
//         };
//         service.setAttributes(attributes);
//         const result = service.getAttributes();
//         expect(result.vie).toBe(attributes.vie);
//         expect(result.rapidite).toBe(attributes.rapidite);
//         expect(result.attaque).toBe(attributes.attaque);
//         expect(result.defense).toBe(attributes.defense);
//     });

//     it('should return default attributes if not set', () => {
//         const defaultAttributes = {
//             vie: 4,
//             rapidite: 4,
//             attaque: 4,
//             defense: 4,
//         };
//         const result = service.getAttributes();
//         expect(result.vie).toBe(defaultAttributes.vie);
//         expect(result.rapidite).toBe(defaultAttributes.rapidite);
//         expect(result.attaque).toBe(defaultAttributes.attaque);
//         expect(result.defense).toBe(defaultAttributes.defense);
//     });
// });
