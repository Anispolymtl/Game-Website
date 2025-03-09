import { Test, TestingModule } from '@nestjs/testing';
import { RoomStateService } from './room-state.service';

describe('RoomStateService', () => {
  let service: RoomStateService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RoomStateService],
    }).compile();

    service = module.get<RoomStateService>(RoomStateService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
