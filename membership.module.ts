import { Module } from '@nestjs/common'; import { MembershipController } from './membership.controller'; import { MembershipService } from './membership.service'; import { JwtAuthGuard } from '../auth/auth.guard';
@Module({controllers:[MembershipController],providers:[MembershipService,JwtAuthGuard]}) export class MembershipModule{}
