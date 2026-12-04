import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import type { UpdateAutoSyncRequest } from '@shared/api.interface';
import { PersonalDataService } from './personal-data.service';

@Controller('api/personal-data')
export class PersonalDataController {
  constructor(private readonly personalDataService: PersonalDataService) {}

  private currentUserId(req: Request): string {
    return String(req.userContext?.userId || 'huili_owner');
  }

  @Get('overview')
  async getOverview(@Req() req: Request) {
    return this.personalDataService.getOverview(this.currentUserId(req));
  }

  @Post('bind')
  async bind(@Req() req: Request) {
    return this.personalDataService.bind(this.currentUserId(req));
  }

  @Post('sync')
  async sync(@Req() req: Request) {
    return this.personalDataService.manualSync(this.currentUserId(req));
  }

  @Patch('auto-sync')
  async setAutoSync(@Req() req: Request, @Body() body: UpdateAutoSyncRequest) {
    if (typeof body?.enabled !== 'boolean') {
      throw new BadRequestException('enabled 必须为布尔值');
    }
    return this.personalDataService.setAutoSync(this.currentUserId(req), body.enabled);
  }
}
