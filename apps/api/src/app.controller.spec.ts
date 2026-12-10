import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('checkpoint status', () => {
    it('returns ONTIME exactly at tolerance', () => {
      expect(appController.getCheckpointStatus({
        actual: '2026-12-09T09:15:00Z',
        target: '2026-12-09T09:00:00Z',
      }).status_ontime).toBe('ONTIME');
    });

    it('returns DELAY one minute after tolerance', () => {
      expect(appController.getCheckpointStatus({
        actual: '2026-12-09T09:16:00Z',
        target: '2026-12-09T09:00:00Z',
      }).status_ontime).toBe('DELAY');
    });
  });
});
