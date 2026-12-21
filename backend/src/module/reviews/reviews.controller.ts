import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  type AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator.js';
import { ProjectRoles } from '../../common/decorators/project-roles.decorator.js';
import {
  REVIEW_ROLES,
  WRITE_ROLES,
} from '../../common/enums/project-role.enum.js';
import { ProjectRoleGuard } from '../../common/guards/project-role.guard.js';
import { ReviewDecisionDto } from './dto/review-decision.dto.js';
import { ReviewResponseDto } from './dto/review-response.dto.js';
import { ReviewsService } from './reviews.service.js';

@UseGuards(ProjectRoleGuard)
@Controller('projects/:projectId/reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  async findAll(
    @Param('projectId') projectId: string,
  ): Promise<ReviewResponseDto[]> {
    const reviews = await this.reviews.findAll(projectId);
    return reviews.map((review) => ReviewResponseDto.from(review));
  }

  @ProjectRoles(...WRITE_ROLES)
  @Post()
  async submit(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<ReviewResponseDto> {
    return ReviewResponseDto.from(
      await this.reviews.submit(projectId, user.id),
    );
  }

  @ProjectRoles(...REVIEW_ROLES)
  @HttpCode(200)
  @Post('decision')
  async decide(
    @Param('projectId') projectId: string,
    @CurrentUser() user: AuthUser,
    @Body() body: ReviewDecisionDto,
  ): Promise<ReviewResponseDto> {
    return ReviewResponseDto.from(
      await this.reviews.decide(
        projectId,
        user.id,
        body.decision,
        body.note ?? '',
      ),
    );
  }
}
