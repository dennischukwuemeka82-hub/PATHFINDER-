import { Module } from '@nestjs/common';
import { PublicationsController } from './publications.controller';
import { PublicationsService } from './publications.service';
import { PaystackProvider } from '../payments/paystack.provider';
import { AdministratorGuard } from '../auth/admin.guard';
@Module({controllers:[PublicationsController],providers:[PublicationsService,PaystackProvider,AdministratorGuard]})
export class PublicationsModule {}
