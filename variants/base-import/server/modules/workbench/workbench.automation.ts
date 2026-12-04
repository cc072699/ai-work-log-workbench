import { Logger } from '@nestjs/common';
import { Automation, BindTrigger } from '@lark-apaas/fullstack-nestjs-core';
import { WorkbenchService } from './workbench.service';

@Automation()
export class WorkbenchAutomationService {
  private readonly logger = new Logger(WorkbenchAutomationService.name);

  constructor(private readonly workbenchService: WorkbenchService) {}

  @BindTrigger('daily_feishu_sync')
  async handleDailyFeishuSync() {
    this.logger.log('开始执行每日定时飞书信息自动检索与 AI 简报更新');
    const count = await this.workbenchService.runScheduledSyncForAllUsers();
    this.logger.log(`每日定时飞书信息自动刷新完成，共更新 ${count} 位用户的工作台简报`);
  }
}
