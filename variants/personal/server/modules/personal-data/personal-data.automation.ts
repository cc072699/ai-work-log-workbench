import { Logger } from '@nestjs/common';
import { Automation, BindTrigger } from '@lark-apaas/fullstack-nestjs-core';
import { PersonalDataService } from './personal-data.service';

@Automation()
export class PersonalDataAutomation {
  private readonly logger = new Logger(PersonalDataAutomation.name);

  constructor(private readonly personalDataService: PersonalDataService) {}

  @BindTrigger('personal_base_daily_sync')
  async syncDailyBaseData(): Promise<void> {
    this.logger.log('开始每日个人数据同步');
    try {
      await this.personalDataService.runScheduledSync();
      this.logger.log('每日个人数据同步结束');
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误';
      this.logger.error(`每日个人数据同步失败: ${message}`);
      throw error;
    }
  }
}
