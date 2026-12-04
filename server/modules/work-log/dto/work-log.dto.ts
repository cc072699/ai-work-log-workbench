import { Type, Transform } from 'class-transformer';
import {
  IsString,
  IsIn,
  IsNumber,
  IsInt,
  IsOptional,
  Min,
  Max,
  IsObject,
} from 'class-validator';
import {
  WORK_LOG_STATUSES,
  WORK_LOG_PRIORITIES,
  type CreateWorkLogRequest,
  type UpdateWorkLogRequest,
  type WorkLogListRequest,
} from '@shared/api.interface';

export class CreateWorkLogDto implements CreateWorkLogRequest {
  @IsString()
  title!: string;

  @IsString()
  workDate!: string;

  @IsString()
  @IsIn(WORK_LOG_STATUSES)
  status!: 'completed' | 'in_progress' | 'not_started';

  @IsString()
  @IsIn(WORK_LOG_PRIORITIES)
  priority!: 'high' | 'medium' | 'low';

  @Type(() => Number)
  @IsNumber()
  durationHours!: number;
}

export class UpdateWorkLogDto implements UpdateWorkLogRequest {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  workDate?: string;

  @IsOptional()
  @IsString()
  @IsIn(WORK_LOG_STATUSES)
  status?: 'completed' | 'in_progress' | 'not_started';

  @IsOptional()
  @IsString()
  @IsIn(WORK_LOG_PRIORITIES)
  priority?: 'high' | 'medium' | 'low';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  durationHours?: number;
}

export class WorkLogListQueryDto implements WorkLogListRequest {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : value,
  )
  @IsString()
  @IsIn(WORK_LOG_STATUSES)
  status?: 'completed' | 'in_progress' | 'not_started';

  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : value,
  )
  @IsString()
  @IsIn(WORK_LOG_PRIORITIES)
  priority?: 'high' | 'medium' | 'low';

  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : value,
  )
  @IsString()
  keyword?: string;

  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : value,
  )
  @IsString()
  dateFrom?: string;

  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : value,
  )
  @IsString()
  dateTo?: string;
}

export class DailyOverviewQueryDto {
  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : value,
  )
  @IsString()
  date?: string;
}

export class AnalysisReportQueryDto {
  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : value,
  )
  @IsString()
  dateFrom?: string;

  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : value,
  )
  @IsString()
  dateTo?: string;
}
