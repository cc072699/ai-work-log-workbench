import { Body, Controller, Delete, Get, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { WorkbenchService } from './workbench.service';
import type { WorkbenchProfile } from './workbench.types';

const BOUND_OWNER_ID = 'huili_owner';

@Controller('api/workbench')
export class WorkbenchController {
  constructor(private readonly workbenchService: WorkbenchService) {}

  private getUser(req: Request) {
    const userName = String(req.userContext?.userName || '汇黎同事');
    return { userId: BOUND_OWNER_ID, userName };
  }

  @Get()
  async getWorkspace(@Req() req: Request) {
    const { userId, userName } = this.getUser(req);
    const data = await this.workbenchService.getOrCreateWorkspace(userId, userName);
    return { data };
  }

  @Patch('profile')
  async updateProfile(@Req() req: Request, @Body() body: Partial<WorkbenchProfile>) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.updateProfile(userId, userName, body);
  }

  @Post('directions')
  async addDirection(
    @Req() req: Request,
    @Body() body: { name: string; emoji?: string; color?: string }
  ) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.addDirection(userId, userName, body);
  }

  @Delete('directions/:id')
  async deleteDirection(@Req() req: Request, @Param('id') id: string) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.deleteDirection(userId, userName, id);
  }

  @Post('notes')
  async addNote(
    @Req() req: Request,
    @Body() body: { title?: string; content?: string; directionId?: string; images?: string[]; tags?: string[] }
  ) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.addNote(userId, userName, body);
  }

  @Delete('notes/:id')
  async deleteNote(@Req() req: Request, @Param('id') id: string) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.deleteNote(userId, userName, id);
  }

  @Post('notes/ai-transform')
  async aiTransformNotes(
    @Req() req: Request,
    @Body() body: { noteIds: string[]; mode: string }
  ) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.aiTransformNotes(userId, userName, body.noteIds, body.mode);
  }

  @Post('todos')
  async addTodo(
    @Req() req: Request,
    @Body() body: { title: string; priority?: 'high' | 'medium' | 'low'; dueDate?: string; source?: string }
  ) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.addTodo(userId, userName, body);
  }

  @Patch('todos/:id')
  async updateTodo(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: Record<string, unknown>
  ) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.updateTodo(userId, userName, id, body);
  }

  @Delete('todos/:id')
  async deleteTodo(@Req() req: Request, @Param('id') id: string) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.deleteTodo(userId, userName, id);
  }

  @Post('todos/ai-rank')
  async aiRankTodos(@Req() req: Request) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.aiRankTodos(userId, userName);
  }

  @Post('sources/chats')
  async bindChats(@Req() req: Request, @Body() body: { chats: { id: string; name: string }[] }) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.bindChats(userId, userName, body.chats);
  }

  @Post('sources/docs')
  async addDoc(@Req() req: Request, @Body() body: { title: string; url?: string }) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.addDoc(userId, userName, body);
  }

  @Delete('sources/docs/:id')
  async removeDoc(@Req() req: Request, @Param('id') id: string) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.removeDoc(userId, userName, id);
  }

  @Post('sources/toggle')
  async toggleSource(@Req() req: Request, @Body() body: { kind: 'chat' | 'doc'; id: string }) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.toggleSource(userId, userName, body.kind, body.id);
  }

  @Post('sources/snippet')
  async addSnippet(@Req() req: Request, @Body() body: { sourceName?: string; content: string }) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.addSnippet(userId, userName, body);
  }

  @Post('sync/run')
  async runSync(@Req() req: Request) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.runSync(userId, userName);
  }

  @Post('sync/adopt-todo')
  async adoptTodo(
    @Req() req: Request,
    @Body() body: { briefingId: string; extractedId: string }
  ) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.adoptTodo(userId, userName, body.briefingId, body.extractedId);
  }

  @Get('ai/context')
  async getAiContext(@Req() req: Request) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.getAiContext(userId, userName);
  }

  @Post('ai/chat')
  async aiChat(@Req() req: Request, @Body() body: { message: string; reply?: string }) {
    const { userId, userName } = this.getUser(req);
    return this.workbenchService.aiChat(userId, userName, body.message, body.reply);
  }
}
