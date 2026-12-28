import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { DatabaseModule } from './common/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { MembershipModule } from './modules/membership/membership.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { CounsellingModule } from './modules/counselling/counselling.module';
import { CommunityModule } from './modules/community/community.module';
import { PublicationsModule } from './modules/publications/publications.module';
import { HealthController } from './common/health.controller';
@Module({controllers:[HealthController],imports:[ConfigModule.forRoot({isGlobal:true,validationSchema:Joi.object({DATABASE_URL:Joi.string().uri({scheme:['postgres','postgresql']}).required(),JWT_ACCESS_SECRET:Joi.string().min(32).required(),OTP_HMAC_SECRET:Joi.string().min(32).required(),OUTBOX_ENCRYPTION_KEY:Joi.string().base64().required(),SUPABASE_URL:Joi.string().uri().required(),SUPABASE_SERVICE_ROLE_KEY:Joi.string().min(30).required(),PUBLICATIONS_STORAGE_BUCKET:Joi.string().default('pathfinder-publications'),CORS_ORIGINS:Joi.string().required(),PORT:Joi.number().default(3000),DB_SSL:Joi.string().valid('true','false').default('true')})}),DatabaseModule,AuthModule,MembershipModule,PaymentsModule,NotificationsModule,CounsellingModule,CommunityModule,PublicationsModule]})
export class AppModule {}
