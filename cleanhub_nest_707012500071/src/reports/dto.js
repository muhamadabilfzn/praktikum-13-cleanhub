import { Transform } from 'class-transformer';
import {
  ValidateIf,
  IsString,
  Length,
  IsInt,
  Min,
  Max,
  Matches,
  IsDateString,
  IsIn,
  IsOptional,
} from 'class-validator';
const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);
const number = ({ value }) =>
  typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
const optional = () => ValidateIf((_, v) => v !== undefined);
export class CreateCategoryDto {
  @Transform(trim) @IsString() @Length(1, 50) nama;
  @optional() @Transform(trim) @IsString() @Length(0, 500) deskripsi;
}
export class UpdateCategoryDto {
  @optional() @Transform(trim) @IsString() @Length(1, 50) nama;
  @optional() @Transform(trim) @IsString() @Length(0, 500) deskripsi;
  @optional() @IsIn(['PATCH']) _method;
}
export class CreateReportDto {
  @Transform(number) @IsInt() @Min(1) @Max(2147483647) category_id;
  @Transform(trim) @IsString() @Length(1, 500) alamat_detail;
  @Transform(trim) @IsString() @Length(10, 500) deskripsi;
}
export class UpdateReportDto {
  @optional() @Transform(number) @IsInt() @Min(1) @Max(2147483647) category_id;
  @optional() @Transform(trim) @IsString() @Length(1, 500) alamat_detail;
  @optional() @Transform(trim) @IsString() @Length(10, 500) deskripsi;
  @optional() @IsIn(['PATCH']) _method;
}
