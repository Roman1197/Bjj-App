import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  adminListQuerySchema,
  adminTechniqueSchema,
  adminUserQuerySchema,
  auditQuerySchema,
  drillInputSchema,
  drillPoseInputSchema,
  grantInputSchema,
  lessonInputSchema,
  moduleInputSchema,
  positionInputSchema,
  programInputSchema,
  relationInputSchema,
  reorderSchema,
  setActiveSchema,
  setRoleSchema,
  tagInputSchema,
  translationInputSchema,
  translationQuerySchema,
  TechniqueType,
  type AdminListQuery,
  type AdminTechniqueInput,
  type AdminUserQuery,
  type AuditQuery,
  type DrillInput,
  type DrillPoseInput,
  type GrantInput,
  type LessonInput,
  type ModuleInput,
  type PositionInput,
  type ProgramInput,
  type RelationInput,
  type ReorderInput,
  type SetActiveInput,
  type SetRoleInput,
  type TagInput,
  type TranslationInput,
  type TranslationQuery,
} from '@bjj/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody, ZodQuery } from '../common/pipes/zod-validation.pipe';
import { AdminContentService } from './admin-content.service';
import { AdminOnly } from './admin-only.decorator';
import { DrillsService } from './drills.service';
import { ProgramsAdminService } from './programs-admin.service';
import { TranslationsService } from './translations.service';
import { UsersAdminService } from './users-admin.service';

const techniqueListQuery = adminListQuerySchema.extend({ type: TechniqueType.optional() });
const uuid = new ParseUUIDPipe({ version: '7' });

/**
 * Everything the admin site does. Platform admins only; every write lands in the audit log
 * with the admin's id.
 */
@Controller('admin')
@AdminOnly()
export class AdminController {
  constructor(
    private readonly content: AdminContentService,
    private readonly programs: ProgramsAdminService,
    private readonly drills: DrillsService,
    private readonly translations: TranslationsService,
    private readonly users: UsersAdminService,
  ) {}

  @Get('stats')
  stats() {
    return this.content.stats();
  }

  // ───────────────────────────── Techniques ────────────────────────────

  @Get('techniques')
  techniques(
    @Query(new ZodQuery(techniqueListQuery)) query: AdminListQuery & { type?: TechniqueType },
  ) {
    return this.content.listTechniques(query);
  }

  @Get('techniques/:id')
  technique(@Param('id', uuid) id: string) {
    return this.content.technique(id);
  }

  @Post('techniques')
  createTechnique(
    @CurrentUser() me: AuthenticatedUser,
    @Body(new ZodBody(adminTechniqueSchema)) body: AdminTechniqueInput,
  ) {
    return this.content.createTechnique(me.id, body);
  }

  @Put('techniques/:id')
  updateTechnique(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(adminTechniqueSchema)) body: AdminTechniqueInput,
  ) {
    return this.content.updateTechnique(me.id, id, body);
  }

  @Delete('techniques/:id')
  @HttpCode(204)
  deleteTechnique(@CurrentUser() me: AuthenticatedUser, @Param('id', uuid) id: string) {
    return this.content.deleteTechnique(me.id, id);
  }

  @Post('techniques/:id/relations')
  addRelation(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(relationInputSchema)) body: RelationInput,
  ) {
    return this.content.addRelation(me.id, id, body);
  }

  @Delete('techniques/:id/relations/:relationId')
  removeRelation(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Param('relationId', uuid) relationId: string,
  ) {
    return this.content.removeRelation(me.id, id, relationId);
  }

  // ───────────────────────────── Positions and tags ─────────────────────

  @Get('positions')
  positions() {
    return this.content.positions();
  }

  @Post('positions')
  createPosition(
    @CurrentUser() me: AuthenticatedUser,
    @Body(new ZodBody(positionInputSchema)) body: PositionInput,
  ) {
    return this.content.savePosition(me.id, null, body);
  }

  @Put('positions/:id')
  updatePosition(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(positionInputSchema)) body: PositionInput,
  ) {
    return this.content.savePosition(me.id, id, body);
  }

  @Delete('positions/:id')
  @HttpCode(204)
  deletePosition(@CurrentUser() me: AuthenticatedUser, @Param('id', uuid) id: string) {
    return this.content.deletePosition(me.id, id);
  }

  @Get('tags')
  tags() {
    return this.content.tags();
  }

  @Post('tags')
  createTag(
    @CurrentUser() me: AuthenticatedUser,
    @Body(new ZodBody(tagInputSchema)) body: TagInput,
  ) {
    return this.content.saveTag(me.id, null, body);
  }

  @Put('tags/:id')
  updateTag(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(tagInputSchema)) body: TagInput,
  ) {
    return this.content.saveTag(me.id, id, body);
  }

  @Delete('tags/:id')
  @HttpCode(204)
  deleteTag(@CurrentUser() me: AuthenticatedUser, @Param('id', uuid) id: string) {
    return this.content.deleteTag(me.id, id);
  }

  // ───────────────────────────── Programs ──────────────────────────────

  @Get('programs')
  programList(@Query(new ZodQuery(adminListQuerySchema)) query: AdminListQuery) {
    return this.programs.list(query);
  }

  @Get('programs/:id')
  program(@Param('id', uuid) id: string) {
    return this.programs.get(id);
  }

  @Post('programs')
  createProgram(
    @CurrentUser() me: AuthenticatedUser,
    @Body(new ZodBody(programInputSchema)) body: ProgramInput,
  ) {
    return this.programs.save(me.id, null, body);
  }

  @Put('programs/:id')
  updateProgram(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(programInputSchema)) body: ProgramInput,
  ) {
    return this.programs.save(me.id, id, body);
  }

  @Delete('programs/:id')
  @HttpCode(204)
  deleteProgram(@CurrentUser() me: AuthenticatedUser, @Param('id', uuid) id: string) {
    return this.programs.remove(me.id, id);
  }

  @Post('programs/:id/modules')
  addModule(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(moduleInputSchema)) body: ModuleInput,
  ) {
    return this.programs.addModule(me.id, id, body);
  }

  @Put('programs/:id/modules/order')
  reorderModules(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(reorderSchema)) body: ReorderInput,
  ) {
    return this.programs.reorderModules(me.id, id, body.ids);
  }

  @Put('programs/:id/modules/:moduleId')
  updateModule(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Param('moduleId', uuid) moduleId: string,
    @Body(new ZodBody(moduleInputSchema)) body: ModuleInput,
  ) {
    return this.programs.updateModule(me.id, id, moduleId, body);
  }

  @Delete('programs/:id/modules/:moduleId')
  removeModule(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Param('moduleId', uuid) moduleId: string,
  ) {
    return this.programs.removeModule(me.id, id, moduleId);
  }

  @Post('programs/:id/modules/:moduleId/lessons')
  addLesson(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Param('moduleId', uuid) moduleId: string,
    @Body(new ZodBody(lessonInputSchema)) body: LessonInput,
  ) {
    return this.programs.addLesson(me.id, id, moduleId, body);
  }

  @Put('programs/:id/modules/:moduleId/lessons/order')
  reorderLessons(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Param('moduleId', uuid) moduleId: string,
    @Body(new ZodBody(reorderSchema)) body: ReorderInput,
  ) {
    return this.programs.reorderLessons(me.id, id, moduleId, body.ids);
  }

  @Put('programs/:id/lessons/:lessonId')
  updateLesson(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Param('lessonId', uuid) lessonId: string,
    @Body(new ZodBody(lessonInputSchema)) body: LessonInput,
  ) {
    return this.programs.updateLesson(me.id, id, lessonId, body);
  }

  @Delete('programs/:id/lessons/:lessonId')
  removeLesson(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Param('lessonId', uuid) lessonId: string,
  ) {
    return this.programs.removeLesson(me.id, id, lessonId);
  }

  // ───────────────────────────── Drills ────────────────────────────────

  @Get('drills')
  drillList() {
    return this.drills.list();
  }

  @Get('drills/poses')
  drillPoses() {
    return this.drills.poses();
  }

  @Put('drills/poses')
  saveDrillPose(
    @CurrentUser() me: AuthenticatedUser,
    @Body(new ZodBody(drillPoseInputSchema)) body: DrillPoseInput,
  ) {
    return this.drills.savePose(me.id, body);
  }

  @Delete('drills/poses/:name')
  removeDrillPose(@CurrentUser() me: AuthenticatedUser, @Param('name') name: string) {
    return this.drills.removePose(me.id, name);
  }

  @Get('drills/:id')
  drill(@Param('id', uuid) id: string) {
    return this.drills.get(id);
  }

  @Post('drills')
  createDrill(
    @CurrentUser() me: AuthenticatedUser,
    @Body(new ZodBody(drillInputSchema)) body: DrillInput,
  ) {
    return this.drills.save(me.id, null, body);
  }

  @Put('drills/:id')
  updateDrill(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(drillInputSchema)) body: DrillInput,
  ) {
    return this.drills.save(me.id, id, body);
  }

  @Delete('drills/:id')
  @HttpCode(204)
  deleteDrill(@CurrentUser() me: AuthenticatedUser, @Param('id', uuid) id: string) {
    return this.drills.remove(me.id, id);
  }

  // ───────────────────────────── Translations ──────────────────────────

  @Get('translations')
  translationList(@Query(new ZodQuery(translationQuerySchema)) query: TranslationQuery) {
    return this.translations.list(query);
  }

  @Put('translations')
  @HttpCode(204)
  saveTranslation(
    @CurrentUser() me: AuthenticatedUser,
    @Body(new ZodBody(translationInputSchema)) body: TranslationInput,
  ) {
    return this.translations.save(me.id, body);
  }

  // ───────────────────────────── Users ─────────────────────────────────

  @Get('users')
  userList(@Query(new ZodQuery(adminUserQuerySchema)) query: AdminUserQuery) {
    return this.users.list(query);
  }

  @Get('users/:id')
  user(@Param('id', uuid) id: string) {
    return this.users.get(id);
  }

  @Put('users/:id/role')
  setRole(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(setRoleSchema)) body: SetRoleInput,
  ) {
    return this.users.setRole(me.id, id, body.role);
  }

  @Put('users/:id/active')
  setActive(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(setActiveSchema)) body: SetActiveInput,
  ) {
    return this.users.setActive(me.id, id, body.isActive);
  }

  @Post('users/:id/entitlements')
  grant(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Body(new ZodBody(grantInputSchema)) body: GrantInput,
  ) {
    return this.users.grant(me.id, id, body);
  }

  @Delete('users/:id/entitlements/:entitlementId')
  revokeGrant(
    @CurrentUser() me: AuthenticatedUser,
    @Param('id', uuid) id: string,
    @Param('entitlementId', uuid) entitlementId: string,
  ) {
    return this.users.revokeGrant(me.id, id, entitlementId);
  }

  // ───────────────────────────── Academies and audit ────────────────────

  @Get('academies')
  academies() {
    return this.users.academies();
  }

  @Get('audit')
  audit(@Query(new ZodQuery(auditQuerySchema)) query: AuditQuery) {
    return this.users.auditLog(query);
  }
}
