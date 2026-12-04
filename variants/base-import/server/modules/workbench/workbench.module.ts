import { Module } from '@nestjs/common';
import { WorkbenchController } from './workbench.controller';
import { WorkbenchService } from './workbench.service';
import { WorkbenchAutomationService } from './workbench.automation';

@Module({
  controllers: [WorkbenchController],
  providers: [WorkbenchService, WorkbenchAutomationService],
})
export class WorkbenchModule {}
