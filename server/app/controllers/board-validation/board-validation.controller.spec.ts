import { Test, TestingModule } from '@nestjs/testing';
import { BoardValidationController } from './board-validation.controller';

describe('BoardValidationController', () => {
  let controller: BoardValidationController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BoardValidationController],
    }).compile();

    controller = module.get<BoardValidationController>(BoardValidationController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
