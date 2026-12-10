import { Controller, Get, Post, Body, BadRequestException } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('/v1/dashboard')
  getDashboard() {
    return this.appService.getDashboard();
  }

  @Post('/v1/checkpoint-status')
  getCheckpointStatus(@Body() body: { actual: string; target: string; toleranceMinutes?: number }) {
    try {
      return this.appService.calculateCheckpointStatus(body.actual, body.target, body.toleranceMinutes);
    } catch {
      throw new BadRequestException('Waktu tidak valid');
    }
  }
}
