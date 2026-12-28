import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { DatabaseService } from '../../common/database.module'; import { hashToken,normalizePhone,randomOpaqueToken } from '../../common/security'; import { encryptForOutbox } from '../../common/crypto'; import * as argon2 from 'argon2'; import { sign } from 'jsonwebtoken'; import { randomUUID } from 'crypto';
@Injectable() export class AuthService { constructor(private db:DatabaseService){}
 async register(input:{phone:string;categoryKey:string;countryCode:string}){
  let phone:string; try { phone=normalizePhone(input.phone); } catch { throw new BadRequestException('Phone number must use international E.164 format'); }
  const category=await this.db.query('SELECT id FROM membership.categories WHERE category_key=$1 AND active=true',[input.categoryKey]); if(!category.rowCount)throw new BadRequestException('Membership category is unavailable');
  const userId=randomUUID(); let applicationId:string;
  try { await this.db.withUser(userId,async c=>{
   await c.query("INSERT INTO identity.users(id,country_code) VALUES($1,$2)",[userId,input.countryCode]);
   await c.query("INSERT INTO identity.user_contacts(user_id,contact_type,contact_value,normalized_value,is_primary) VALUES($1,'phone',$2,$2,true)",[userId,phone]);
   const a=await c.query("INSERT INTO membership.applications(user_id,category_id,status,country_code,submitted_at) VALUES($1,$2,'awaiting_payment',$3,now()) RETURNING id",[userId,category.rows[0].id,input.countryCode]); applicationId=a.rows[0].id;
   await c.query("INSERT INTO operations.outbox_events(event_type,aggregate_type,aggregate_id,payload) VALUES('membership.payment_required','membership_application',$1,jsonb_build_object('applicationId',$1))",[applicationId]);
  }); } catch(e:any) { if(e?.code==='23505') throw new BadRequestException('This phone number is already associated with an account'); throw e; }
  return {applicationId,status:'awaiting_payment',message:'Application received. Complete payment. A one-time activation code will be sent after payment is independently verified.'};
 }
 async verifyPhone(applicationId:string,code:string){
  const setup=randomOpaqueToken();
  const uid=await this.db.withUser(null,async c=>{
   const result=await c.query('SELECT identity.consume_membership_otp($1,$2) AS user_id',[applicationId,hashToken(code)]);
   const userId=result.rows[0]?.user_id; if(!userId) return null;
   await c.query("SELECT set_config('app.user_id',$1,true),set_config('app.actor_role','member',true)",[userId]);
   const contact=await c.query("SELECT normalized_value FROM identity.user_contacts WHERE user_id=$1 AND contact_type='phone'",[userId]);
   const sealed=encryptForOutbox(JSON.stringify({to:contact.rows[0].normalized_value,template:'pin_setup_link',token:setup}));
   await c.query("INSERT INTO identity.one_time_tokens(user_id,purpose,token_hash,channel,expires_at) VALUES($1,'pin_setup',$2,'whatsapp',now()+interval '20 minutes')",[userId,hashToken(setup)]);
   await c.query("INSERT INTO operations.outbox_events(event_type,aggregate_type,aggregate_id,payload) VALUES('auth.pin_setup_delivery','user',$1,$2::jsonb)",[userId,JSON.stringify(sealed)]);
   return userId;
  });
  if(!uid) throw new UnauthorizedException('Verification code is invalid or expired');
  return {status:'activation_verified',nextStep:'set_private_pin',setupDelivery:'secure_notification_pending'};
 }
 async setPin(setupToken:string,pin:string){
  if(!/^\d{6,12}$/.test(pin))throw new BadRequestException('PIN must contain 6–12 digits');
  const ph=await argon2.hash(pin); const result=await this.db.query('SELECT identity.complete_pin_setup($1,$2) AS user_id',[hashToken(setupToken),ph]);
  if(!result.rows[0]?.user_id)throw new UnauthorizedException('Setup token invalid, expired or already used');
  return {status:'pin_created',nextStep:'complete_profile'};
 }
 async login(phone:string,pin:string){const p=normalizePhone(phone);const q=await this.db.query('SELECT * FROM identity.lookup_pin($1)',[p]); if(!q.rowCount||!(await argon2.verify(q.rows[0].credential_hash,pin)))throw new UnauthorizedException('Invalid phone number or PIN'); const uid=q.rows[0].user_id; const accessToken=sign({sub:uid},process.env.JWT_ACCESS_SECRET!,{expiresIn:process.env.JWT_ACCESS_TTL||'15m',issuer:'pathfinder-api',audience:'pathfinder-client'});const profile=await this.db.withUser(uid,async c=>c.query('SELECT profile_completed_at FROM membership.profiles WHERE user_id=$1',[uid]));return {accessToken,tokenType:'Bearer',expiresIn:process.env.JWT_ACCESS_TTL||'15m',profileComplete:!!profile.rows[0]?.profile_completed_at,nextStep:profile.rows[0]?.profile_completed_at?'member_home':'complete_profile'}; }
}
