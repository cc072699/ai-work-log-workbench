import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { NeedLogin } from '@lark-apaas/fullstack-nestjs-core';
import { WorkLogService } from './work-log.service';
import {
  CreateWorkLogDto,
  UpdateWorkLogDto,
  WorkLogListQueryDto,
  DailyOverviewQueryDto,
  AnalysisReportQueryDto,
} from './dto/work-log.dto';
import type {
  WorkLog,
  WorkLogListResponse,
  DailyOverview,
  AnalysisReport,
} from '@shared/api.interface';

@Controller('api/work-logs')
export class WorkLogController {
  constructor(private readonly workLogService: WorkLogService) {}

  @Get()
  async getList(
    @Query() query: WorkLogListQueryDto,
  ): Promise<WorkLogListResponse> {
    return this.workLogService.getList(query);
  }

  @Get('stats/daily')
  async getDailyOverview(
    @Query() query: DailyOverviewQueryDto,
  ): Promise<DailyOverview> {
    return this.workLogService.getDailyOverview(query.date);
  }

  @Get('analysis')
  async getAnalysis(
    @Query() query: AnalysisReportQueryDto,
  ): Promise<AnalysisReport> {
    return this.workLogService.getAnalysisReport(query.dateFrom, query.dateTo);
  }

  @Get(':id')
  async getById(@Param('id') id: string): Promise<WorkLog> {
    return this.workLogService.getById(id);
  }

  @NeedLogin()
  @Post()
  async create(
    @Req() req: Request,
    @Body() dto: CreateWorkLogDto,
  ): Promise<WorkLog> {
    const { userId } = req.userContext;
    return this.workLogService.create(dto, userId);
  }

  @NeedLogin()
  @Patch(':id')
  async update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateWorkLogDto,
  ): Promise<WorkLog> {
    const { userId } = req.userContext;
    return this.workLogService.update(id, dto, userId);
  }

  @NeedLogin()
  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    return this.workLogService.remove(id);
  }
}
