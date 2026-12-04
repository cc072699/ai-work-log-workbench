import { Body, Controller, Post, Res } from '@nestjs/common';
import { NeedLogin } from '@lark-apaas/fullstack-nestjs-core';
import type { Response } from 'express';
import { AiAssistantService } from './ai-assistant.service';
import { AiChatDto, GenerateReportDto } from './dto/ai-assistant.dto';

@Controller('api/ai-assistant')
@NeedLogin()
export class AiAssistantController {
  constructor(private readonly aiAssistantService: AiAssistantService) {}

  @Post('chat')
  async chat(
    @Body() dto: AiChatDto,
    @Res() res: Response,
  ): Promise<void> {
    return this.aiAssistantService.chat(dto.message, res);
  }

  @Post('generate-report')
  async generateReport(
    @Body() dto: GenerateReportDto,
    @Res() res: Response,
  ): Promise<void> {
    return this.aiAssistantService.generateReport(
      dto.dateFrom,
      dto.dateTo,
      res,
    );
  }
}
