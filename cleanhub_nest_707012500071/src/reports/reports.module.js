import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Category, Report } from './entities';
import { ReportsService } from './reports.service';
import { CategoryController, ReportController } from './reports.controller';
@Module({
  imports: [TypeOrmModule.forFeature([Category, Report]), AuthModule],
  providers: [ReportsService],
  controllers: [CategoryController, ReportController],
})
export class ReportsModule {}
