import { Injectable, BadRequestException, ServiceUnavailableException } from '@nestjs/common'; import { randomUUID } from 'crypto';
import { DatabaseService } from '../../common/database.module';
@Injectable()
export class MembershipService {
 constructor(private db:DatabaseService){}
 async createProfilePhotoUpload(userId:string,input:{fileName:string;contentType:string}){
  if(!['image/jpeg','image/png','image/webp'].includes(input.contentType))throw new BadRequestException('Use a JPG, PNG or WEBP profile photo');
  const ext=(input.fileName.split('.').pop()||'').toLowerCase();const extMap:Record<string,string>={'jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','webp':'image/webp'};if(extMap[ext]!==input.contentType)throw new BadRequestException('Photo extension and file type do not match');
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;const url=process.env.SUPABASE_URL||'https://xskakpuegnysymbefdmv.supabase.co';const bucket='pathfinder-profile-photos';if(!key)throw new ServiceUnavailableException('Private profile-photo storage is not configured');
  const objectKey=`${userId}/${randomUUID()}.${ext}`;const response=await fetch(`${url}/storage/v1/object/upload/sign/${bucket}/${objectKey.split('/').map(encodeURIComponent).join('/')}`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({})});if(!response.ok)throw new ServiceUnavailableException('Could not prepare secure photo upload');const data:any=await response.json();return {bucket,objectKey,token:data.token,uploadUrl:data.url?`${url}/storage/v1${data.url}`:null};
 }
 categories(){return this.db.query('SELECT category_key AS key,display_name AS name,description FROM membership.categories WHERE active=true ORDER BY display_name').then(r=>r.rows);}
 async profile(userId:string,dto:{fullName:string;countryOfResidence:string;occupation?:string;areasOfInterest?:string[];acceptGuidelines:boolean;acceptPrivacy:boolean;profilePhotoObjectKey?:string;profilePhotoConsent?:boolean;coarseLatitude?:number;coarseLongitude?:number;locationConsent?:boolean}){
  if(!dto.acceptGuidelines||!dto.acceptPrivacy) throw new BadRequestException('Community guidelines and privacy terms must be accepted');
  if(dto.profilePhotoConsent && !dto.profilePhotoObjectKey) throw new BadRequestException('A photograph must be captured before photo consent is submitted');
  if(dto.profilePhotoObjectKey && (!dto.profilePhotoConsent || !dto.profilePhotoObjectKey.startsWith(`${userId}/`))) throw new BadRequestException('Profile photo requires explicit consent and a valid private upload');
  if(dto.profilePhotoObjectKey){const key=process.env.SUPABASE_SERVICE_ROLE_KEY;const url=process.env.SUPABASE_URL||'https://xskakpuegnysymbefdmv.supabase.co';if(!key)throw new ServiceUnavailableException('Private profile-photo storage is not configured');const check=await fetch(`${url}/storage/v1/object/authenticated/pathfinder-profile-photos/${dto.profilePhotoObjectKey.split('/').map(encodeURIComponent).join('/')}`,{method:'HEAD',headers:{apikey:key,Authorization:`Bearer ${key}`}});if(!check.ok)throw new BadRequestException('The uploaded profile photograph could not be verified');}
  if(dto.locationConsent && (dto.coarseLatitude===undefined || dto.coarseLongitude===undefined)) throw new BadRequestException('Location consent requires an approximate location');
  if((dto.coarseLatitude!==undefined || dto.coarseLongitude!==undefined) && (!dto.locationConsent || dto.coarseLatitude===undefined || dto.coarseLongitude===undefined || Math.abs(dto.coarseLatitude)>90 || Math.abs(dto.coarseLongitude)>180)) throw new BadRequestException('Location requires explicit consent and valid coordinates');
  return this.db.withUser(userId,async c=>{
   const app=await c.query("SELECT 1 FROM membership.records WHERE user_id=$1 AND status='active' LIMIT 1",[userId]);
   if(!app.rowCount) throw new BadRequestException('An active verified membership is required');
   await c.query(`INSERT INTO membership.profiles(user_id,full_name,country_of_residence,occupation,areas_of_interest,profile_photo_object_key,profile_photo_consent_at,coarse_latitude,coarse_longitude,location_consent_at,location_precision,profile_completed_at,updated_at)
    VALUES($1,$2,$3,$4,$5,$6,CASE WHEN $7 THEN now() ELSE NULL END,$8,$9,CASE WHEN $10 THEN now() ELSE NULL END,CASE WHEN $10 THEN 'coarse' ELSE 'none' END,now(),now()) ON CONFLICT(user_id) DO UPDATE SET full_name=EXCLUDED.full_name,country_of_residence=EXCLUDED.country_of_residence,occupation=EXCLUDED.occupation,areas_of_interest=EXCLUDED.areas_of_interest,profile_photo_object_key=CASE WHEN $7 THEN EXCLUDED.profile_photo_object_key ELSE NULL END,profile_photo_consent_at=CASE WHEN $7 THEN now() ELSE NULL END,coarse_latitude=CASE WHEN $10 THEN EXCLUDED.coarse_latitude ELSE NULL END,coarse_longitude=CASE WHEN $10 THEN EXCLUDED.coarse_longitude ELSE NULL END,location_consent_at=CASE WHEN $10 THEN now() ELSE NULL END,location_precision=CASE WHEN $10 THEN 'coarse' ELSE 'none' END,profile_completed_at=now(),updated_at=now()`,
    [userId,dto.fullName.trim(),dto.countryOfResidence,dto.occupation||null,dto.areasOfInterest||[],dto.profilePhotoConsent?dto.profilePhotoObjectKey||null:null,!!dto.profilePhotoConsent,dto.locationConsent?Math.round(dto.coarseLatitude!*100)/100:null,dto.locationConsent?Math.round(dto.coarseLongitude!*100)/100:null,!!dto.locationConsent]);
   await c.query(`INSERT INTO membership.agreements(user_id,agreement_type,version) VALUES($1,'community_guidelines','1.0'),($1,'privacy_notice','1.1') ON CONFLICT DO NOTHING`,[userId]);
   if(dto.profilePhotoConsent) await c.query(`INSERT INTO membership.agreements(user_id,agreement_type,version) VALUES($1,'profile_photo_consent','1.0') ON CONFLICT DO NOTHING`,[userId]);
   if(dto.locationConsent) await c.query(`INSERT INTO membership.agreements(user_id,agreement_type,version) VALUES($1,'coarse_location_consent','1.0') ON CONFLICT DO NOTHING`,[userId]);
   return {status:'profile_completed',memberAccess:'enabled'};
  });
 }
}
