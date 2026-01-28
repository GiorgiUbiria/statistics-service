import {
  BadRequestException,
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Query,
} from '@nestjs/common';

import { LogsService } from './logs.service';

@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get()
  async getLogs(
    @Query('path') filePath?: string,
    @Query('lines', new DefaultValuePipe(200), ParseIntPipe) lines?: number
  ) {
    if (lines !== undefined && lines <= 0) {
      throw new BadRequestException('lines must be a positive integer');
    }

    return this.logsService.readLog(filePath, lines);
  }
}
