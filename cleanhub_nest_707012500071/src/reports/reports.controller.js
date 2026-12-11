import {
  Controller,
  Bind,
  Dependencies,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Req,
  Body,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { validationPipe } from '../common/validation.pipe';
import { ReportsService } from './reports.service';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateReportDto,
  UpdateReportDto,
} from './dto';
@Controller()
@Dependencies(ReportsService)
export class CategoryController {
  constructor(service) {
    this.service = service;
  }
  @Get('statistik') stats() {
    return this.service.stats();
  }
  @Get('categories') @UseGuards(JwtAuthGuard) @Bind(Req(), Query('page')) list(
    req,
    page,
  ) {
    return this.service.list(this.service.parents, page, req.user);
  }
  @Get('categories/:id')
  @UseGuards(JwtAuthGuard)
  @Bind(Param('id'), Req())
  async detail(id, req) {
    return await this.service.one(this.service.parents, id);
  }
  @Post('categories')
  @UseGuards(JwtAuthGuard)
  @Bind(
    Req(),
    Body(validationPipe(CreateCategoryDto)),
    Param('id'),
    UploadedFile(),
  )
  create(req, body, id, file) {
    return this.service.writeParent(id, body, req.user, file);
  }
  @Patch('categories/:id')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @Bind(
    Req(),
    Body(validationPipe(UpdateCategoryDto)),
    Param('id'),
    UploadedFile(),
  )
  update(req, body, id, file) {
    return this.service.writeParent(id, body, req.user, file);
  }
  @Post('categories/:id')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @Bind(
    Req(),
    Body(validationPipe(UpdateCategoryDto)),
    Param('id'),
    UploadedFile(),
  )
  updateForm(req, body, id, file) {
    return this.service.writeParent(id, body, req.user, file);
  }
  @Delete('categories/:id')
  @UseGuards(JwtAuthGuard)
  @Bind(Param('id'), Req())
  async remove(id, req) {
    this.service.admin(req.user);
    return this.service.remove(
      this.service.parents,
      await this.service.one(this.service.parents, id),
    );
  }
}
@Controller()
@Dependencies(ReportsService)
export class ReportController {
  constructor(service) {
    this.service = service;
  }
  @Get('reports') @UseGuards(JwtAuthGuard) @Bind(Req(), Query('page')) list(
    req,
    page,
  ) {
    return this.service.list(this.service.items, page, req.user);
  }
  @Get('reports/:id')
  @UseGuards(JwtAuthGuard)
  @Bind(Param('id'), Req())
  async detail(id, req) {
    return this.service.view(await this.service.owned(id, req.user));
  }
  @Get('reports/:id/foto') @Bind(Param('id'), Res(), Query('key')) image(id, res, key) {
    return this.service.image(id, res, key);
  }
  @Post('reports')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('foto', { limits: { fileSize: 2097153 } }))
  @Bind(
    Req(),
    Body(validationPipe(CreateReportDto)),
    Param('id'),
    UploadedFile(),
  )
  create(req, body, id, file) {
    return this.service.writeItem(id, body, req.user, file);
  }
  @Patch('reports/:id')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('foto', { limits: { fileSize: 2097153 } }))
  @Bind(
    Req(),
    Body(validationPipe(UpdateReportDto)),
    Param('id'),
    UploadedFile(),
  )
  update(req, body, id, file) {
    return this.service.writeItem(id, body, req.user, file);
  }
  @Post('reports/:id')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('foto', { limits: { fileSize: 2097153 } }))
  @Bind(
    Req(),
    Body(validationPipe(UpdateReportDto)),
    Param('id'),
    UploadedFile(),
  )
  updateForm(req, body, id, file) {
    return this.service.writeItem(id, body, req.user, file);
  }
  @Delete('reports/:id')
  @UseGuards(JwtAuthGuard)
  @Bind(Param('id'), Req())
  async remove(id, req) {
    return this.service.deleteItem(id, req.user);
  }
}
