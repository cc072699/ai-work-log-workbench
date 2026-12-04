import { Module } from '@nestjs/common';
import { PersonalDataAutomation } from './personal-data.automation';
import { PersonalDataController } from './personal-data.controller';
import { PersonalDataService } from './personal-data.service';
import { PersonalSyncService } from './personal-sync.service';

@Module({
  controllers: [PersonalDataController],
  providers: [PersonalDataService, PersonalSyncService, PersonalDataAutomation],
})
export class PersonalDataModule {}
