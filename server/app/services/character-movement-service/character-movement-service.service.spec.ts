import { Test, TestingModule } from '@nestjs/testing';
import { CharacterMovementServiceService } from './character-movement-service.service';

describe('CharacterMovementServiceService', () => {
  let service: CharacterMovementServiceService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CharacterMovementServiceService],
    }).compile();

    service = module.get<CharacterMovementServiceService>(CharacterMovementServiceService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
