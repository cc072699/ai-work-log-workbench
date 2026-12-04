import { IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import type {
  AiChatRequest,
  GenerateReportRequest,
} from '@shared/api.interface';

export class AiChatDto implements AiChatRequest {
  @IsString()
  message!: string;
}

export class GenerateReportDto implements GenerateReportRequest {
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
