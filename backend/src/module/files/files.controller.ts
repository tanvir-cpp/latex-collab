import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiExcludeEndpoint } from '@nestjs/swagger';
import type { Response } from 'express';
import { ProjectRoles } from '../../common/decorators/project-roles.decorator.js';
import { WRITE_ROLES } from '../../common/enums/project-role.enum.js';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { StorageService } from '../storage/storage.service.js';
import { mimeTypeOf } from './asset-type.js';
import { CreateFileDto } from './dto/create-file.dto.js';
import { FileResponseDto } from './dto/file-response.dto.js';
import { RenameFileDto } from './dto/rename-file.dto.js';
import { extensionOf } from './file-path.js';
import { FilesService } from './files.service.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ASSET_NAME = /^[0-9a-f-]{36}\.[a-z]+$/;

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId')
export class FilesController {
  constructor(
    private readonly files: FilesService,
    private readonly storage: StorageService,
  ) {}

  @Get('files')
  async findAll(
    @Param('projectId') projectId: string,
  ): Promise<FileResponseDto[]> {
    const files = await this.files.findAll(projectId);
    return files.map((file) => FileResponseDto.from(file));
  }

  @ProjectRoles(...WRITE_ROLES)
  @Post('files')
  async create(
    @Param('projectId') projectId: string,
    @Body() body: CreateFileDto,
  ): Promise<FileResponseDto> {
    return FileResponseDto.from(
      await this.files.createText(projectId, body.path),
    );
  }

  @ProjectRoles(...WRITE_ROLES)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['path', 'file'],
      properties: {
        path: { type: 'string' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES } }),
  )
  @Post('uploads')
  async upload(
    @Param('projectId') projectId: string,
    @Body() body: CreateFileDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<FileResponseDto> {
    if (!file) {
      throw new BadRequestException('Choose a file to upload');
    }
    return FileResponseDto.from(
      await this.files.createAsset(projectId, body.path, file.buffer),
    );
  }

  @ProjectRoles(...WRITE_ROLES)
  @Patch('files/:fileId')
  async rename(
    @Param('projectId') projectId: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @Body() body: RenameFileDto,
  ): Promise<FileResponseDto> {
    return FileResponseDto.from(
      await this.files.rename(projectId, fileId, body.path),
    );
  }

  @ProjectRoles(...WRITE_ROLES)
  @HttpCode(204)
  @Delete('files/:fileId')
  remove(
    @Param('projectId') projectId: string,
    @Param('fileId', ParseUUIDPipe) fileId: string,
  ): Promise<void> {
    return this.files.remove(projectId, fileId);
  }

  @ApiExcludeEndpoint()
  @Get('assets/:name')
  async asset(
    @Param('projectId') projectId: string,
    @Param('name') name: string,
    @Res() response: Response,
  ) {
    const mimeType = mimeTypeOf(extensionOf(name));
    if (!ASSET_NAME.test(name) || !mimeType) {
      throw new NotFoundException('File not found');
    }
    const content = await this.storage.read(`${projectId}/${name}`);
    response
      .set({
        'Content-Type': mimeType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=31536000, immutable',
      })
      .send(content);
  }
}
