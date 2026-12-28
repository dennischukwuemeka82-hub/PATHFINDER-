import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException, ForbiddenException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { DatabaseService } from '../../common/database.module';
import { PaystackProvider } from '../payments/paystack.provider';
@Injectable()
export class PublicationsService {
 constructor(private readonly db:DatabaseService,private readonly paystack:PaystackProvider){}
 async catalogue(){const r=await this.db.query(`SELECT id,slug,title,subtitle,author_name,description,category,language_code,cover_object_key,currency,price_minor,is_free,published_at FROM digital.publications WHERE is_published=true ORDER BY published_at DESC NULLS LAST`);return r.rows;}
 async detail(slug:string){const r=await this.db.query(`SELECT id,slug,title,subtitle,author_name,description,category,language_code,cover_object_key,preview_object_key,currency,price_minor,is_free,published_at FROM digital.publications WHERE slug=$1 AND is_published=true`,[slug]);if(!r.rowCount)throw new NotFoundException('Publication not found');return r.rows[0];}
 async checkout(userId:string,input:{publicationId:string,email:string}){
  const p=await this.db.query(`SELECT id,title,currency,price_minor,is_free FROM digital.publications WHERE id=$1 AND is_published=true`,[input.publicationId]);if(!p.rowCount)throw new NotFoundException('Publication not found');const item=p.rows[0];
  const prior=await this.db.query(`SELECT b.status,t.checkout_url,t.provider_reference,t.status AS payment_status FROM digital.purchases b LEFT JOIN finance.transactions t ON t.id=b.transaction_id WHERE b.publication_id=$1 AND b.user_id=$2`,[item.id,userId]);if(prior.rows[0]?.status==='paid')return {alreadyOwned:true};if(prior.rows[0]?.status==='pending' && prior.rows[0]?.payment_status==='pending' && prior.rows[0]?.checkout_url)return {provider:'paystack',reference:prior.rows[0].provider_reference,checkoutUrl:prior.rows[0].checkout_url,status:'pending'};
  if(item.is_free){await this.db.query(`INSERT INTO digital.purchases(publication_id,user_id,amount_minor,currency,status,purchased_at) VALUES($1,$2,0,$3,'paid',now()) ON CONFLICT(publication_id,user_id) DO UPDATE SET status='paid',purchased_at=now()`,[item.id,userId,item.currency]);return {free:true,downloadPath:`/api/v1/publications/${item.id}/download`};}
  if(String(item.currency).trim().toUpperCase()!=='NGN')throw new ServiceUnavailableException('This publication currency is not enabled for Paystack checkout yet');
  const ref=`PFP-${randomUUID()}`;const checkout=await this.paystack.initializeCheckout({email:input.email,amountMinor:Number(item.price_minor),currency:String(item.currency).trim().toUpperCase(),reference:ref,callbackUrl:process.env.PAYMENT_CALLBACK_URL,metadata:{purpose:'publication',publication_id:item.id,user_id:userId}});
  const tx=await this.db.query(`INSERT INTO finance.transactions(user_id,purpose,provider,provider_reference,amount_minor,currency,status,idempotency_key,checkout_url,provider_access_code) VALUES($1,'publication','paystack',$2,$3,$4,'pending',$5,$6,$7) RETURNING id`,[userId,checkout.reference,item.price_minor,item.currency,`publication:${item.id}:${userId}:${checkout.reference}`,checkout.checkoutUrl,checkout.accessCode||null]);
  await this.db.query(`INSERT INTO digital.purchases(publication_id,user_id,transaction_id,amount_minor,currency,status) VALUES($1,$2,$3,$4,$5,'pending') ON CONFLICT(publication_id,user_id) DO UPDATE SET transaction_id=EXCLUDED.transaction_id,amount_minor=EXCLUDED.amount_minor,currency=EXCLUDED.currency,status='pending'`,[item.id,userId,tx.rows[0].id,item.price_minor,item.currency]);
  return {provider:'paystack',reference:checkout.reference,checkoutUrl:checkout.checkoutUrl,status:'pending'};
 }
 async adminOverview(){
  const [totals,latest,gross,top]=await Promise.all([
   this.db.query(`SELECT count(*) FILTER(WHERE is_published) AS published_count,count(*) AS total_count FROM digital.publications`),
   this.db.query(`SELECT count(*) AS paid_orders,COALESCE(max(purchased_at),NULL) AS last_sale FROM digital.purchases WHERE status='paid'`),
   this.db.query(`SELECT currency,COALESCE(sum(amount_minor),0) AS gross_minor FROM digital.purchases WHERE status='paid' GROUP BY currency ORDER BY currency`),
   this.db.query(`SELECT p.id,p.title,p.slug,p.author_name,p.currency,p.price_minor,p.is_free,p.is_published,p.created_at,p.updated_at,(SELECT count(*) FROM digital.purchases b WHERE b.publication_id=p.id AND b.status='paid') AS paid_sales,(SELECT COALESCE(sum(b.amount_minor),0) FROM digital.purchases b WHERE b.publication_id=p.id AND b.status='paid') AS gross_minor FROM digital.publications p ORDER BY p.updated_at DESC LIMIT 100`)
  ]);
  const items = await Promise.all(top.rows.map(async (item:any) => ({...item, coverUrl: item.cover_object_key ? await this.signedAssetUrl(item.cover_object_key, 3600) : null})));
  return {publications:totals.rows[0],sales:latest.rows[0],grossByCurrency:gross.rows,items};
 }
 async adminSales(){
  const r=await this.db.query(`SELECT b.id,b.status,b.amount_minor,b.currency,b.purchased_at,p.title AS publication_title,p.slug, b.user_id FROM digital.purchases b JOIN digital.publications p ON p.id=b.publication_id ORDER BY b.created_at DESC LIMIT 500`);return r.rows;
 }
 async createUpload(input:{kind:'publication'|'cover'|'preview';fileName:string;contentType:string;sizeBytes:number}){
  const allowed:Record<string,string[]>={publication:['application/pdf','application/epub+zip'],cover:['image/jpeg','image/png','image/webp'],preview:['application/pdf']};
  if(!allowed[input.kind]?.includes(input.contentType))throw new BadRequestException('File type is not permitted for this upload');
  const maxBytes=input.kind==='cover'?5*1024*1024:50*1024*1024;
  if(!Number.isSafeInteger(input.sizeBytes)||input.sizeBytes<1||input.sizeBytes>maxBytes)throw new BadRequestException(`File exceeds the ${Math.round(maxBytes/1024/1024)} MB limit`);
  const ext=(input.fileName.split('.').pop()||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const allowedExt:Record<string,string[]>={publication:['pdf','epub'],cover:['jpg','jpeg','png','webp'],preview:['pdf']};
  if(!allowedExt[input.kind].includes(ext))throw new BadRequestException('File extension does not match the selected upload type');
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;const url=process.env.SUPABASE_URL||'https://xskakpuegnysymbefdmv.supabase.co';const bucket=process.env.PUBLICATIONS_STORAGE_BUCKET||'pathfinder-publications';
  if(!key)throw new ServiceUnavailableException('Private publication storage is not configured');
  const objectKey=`${input.kind}/${randomUUID()}.${ext}`;
  const response=await fetch(`${url}/storage/v1/object/upload/sign/${encodeURIComponent(bucket)}/${objectKey.split('/').map(encodeURIComponent).join('/')}`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({})});
  if(!response.ok)throw new ServiceUnavailableException('Could not prepare secure upload');const data:any=await response.json();
  const uploadUrl=`${url}/storage/v1/object/upload/sign/${encodeURIComponent(bucket)}/${objectKey.split('/').map(encodeURIComponent).join('/')}?token=${encodeURIComponent(data.token)}`;
  return {bucket,objectKey,token:data.token,uploadUrl,contentType:input.contentType};
 }
 async signedAssetUrl(objectKey:string,expiresIn=3600):Promise<string|null>{
  const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;const base=process.env.SUPABASE_URL||'https://xskakpuegnysymbefdmv.supabase.co';const bucket=process.env.PUBLICATIONS_STORAGE_BUCKET||'pathfinder-publications';
  if(!secret)throw new ServiceUnavailableException('Private publication storage is not configured');
  const response=await fetch(`${base}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${objectKey.split('/').map(encodeURIComponent).join('/')}`,{method:'POST',headers:{apikey:secret,Authorization:`Bearer ${secret}`,'Content-Type':'application/json'},body:JSON.stringify({expiresIn})});
  if(!response.ok)return null;const data:any=await response.json();return data.signedURL?.startsWith('http')?data.signedURL:`${base}/storage/v1${data.signedURL}`;
 }
 async assertPublicationObject(key:string,kind:'publication'|'cover'|'preview'){const prefix=kind+'/';if(!key.startsWith(prefix)||key.includes('..'))throw new BadRequestException('Invalid private storage object key');const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;const base=process.env.SUPABASE_URL||'https://xskakpuegnysymbefdmv.supabase.co';if(!secret)throw new ServiceUnavailableException('Private publication storage is not configured');const check=await fetch(`${base}/storage/v1/object/authenticated/${process.env.PUBLICATIONS_STORAGE_BUCKET||'pathfinder-publications'}/${key.split('/').map(encodeURIComponent).join('/')}`,{method:'HEAD',headers:{apikey:secret,Authorization:`Bearer ${secret}`}});if(!check.ok)throw new BadRequestException('An uploaded publication asset could not be verified');}
 async savePublication(input:any){
  const slug=String(input.slug||'').trim().toLowerCase();if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))throw new BadRequestException('Use a URL-safe publication slug');
  const title=String(input.title||'').trim(),author=String(input.authorName||'').trim(),description=String(input.description||'').trim();
  if(!title||!author||!description||!input.fileObjectKey)throw new BadRequestException('Title, author, description and publication file are required');
  const free=!!input.isFree,currency=String(input.currency||'NGN').toUpperCase();const price=free?0:Number(input.priceMinor);
  if(input.publish&&!free&&currency!=='NGN')throw new BadRequestException('Paid publication checkout is currently enabled for NGN only. Save this title as a draft until its currency is enabled.');
  if(!/^[A-Z]{3}$/.test(currency)||!Number.isSafeInteger(price)||price<0||(!free&&price<=0))throw new BadRequestException('Enter a valid currency and positive price, or mark the publication as free');
  await this.assertPublicationObject(String(input.fileObjectKey),'publication');if(input.coverObjectKey)await this.assertPublicationObject(String(input.coverObjectKey),'cover');if(input.previewObjectKey)await this.assertPublicationObject(String(input.previewObjectKey),'preview');
  const values=[slug,title,String(input.subtitle||'').trim()||null,author,description,String(input.category||'general').trim(),String(input.languageCode||'en').trim(),String(input.coverObjectKey||'').trim()||null,String(input.fileObjectKey),String(input.previewObjectKey||'').trim()||null,currency,price,free,!!input.publish];
  const r=await this.db.query(`INSERT INTO digital.publications(slug,title,subtitle,author_name,description,category,language_code,cover_object_key,file_object_key,preview_object_key,currency,price_minor,is_free,is_published,published_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,CASE WHEN $14 THEN now() ELSE NULL END) ON CONFLICT(slug) DO UPDATE SET title=EXCLUDED.title,subtitle=EXCLUDED.subtitle,author_name=EXCLUDED.author_name,description=EXCLUDED.description,category=EXCLUDED.category,language_code=EXCLUDED.language_code,cover_object_key=EXCLUDED.cover_object_key,file_object_key=EXCLUDED.file_object_key,preview_object_key=EXCLUDED.preview_object_key,currency=EXCLUDED.currency,price_minor=EXCLUDED.price_minor,is_free=EXCLUDED.is_free,is_published=EXCLUDED.is_published,published_at=CASE WHEN EXCLUDED.is_published THEN COALESCE(digital.publications.published_at,now()) ELSE NULL END,updated_at=now() RETURNING id,slug,title,is_published`,values);
  return r.rows[0];
 }
 async setPublicationStatus(id:string,publish:boolean){const r=await this.db.query(`UPDATE digital.publications SET is_published=$2,published_at=CASE WHEN $2 THEN COALESCE(published_at,now()) ELSE NULL END,updated_at=now() WHERE id=$1 RETURNING id,slug,title,is_published`,[id,publish]);if(!r.rowCount)throw new NotFoundException('Publication not found');return r.rows[0];}

 async grantPaidPurchase(transactionId:string){await this.db.query(`UPDATE digital.purchases SET status='paid',purchased_at=now() WHERE transaction_id=$1 AND status<>'paid'`,[transactionId]);}
 async library(userId:string){const r=await this.db.query(`SELECT p.id,p.slug,p.title,p.author_name,p.cover_object_key,p.currency,p.price_minor,b.purchased_at FROM digital.purchases b JOIN digital.publications p ON p.id=b.publication_id WHERE b.user_id=$1 AND b.status='paid' AND p.is_published=true ORDER BY b.purchased_at DESC`,[userId]);return r.rows;}
 async download(userId:string,publicationId:string){
  const owns=await this.db.query(`SELECT p.file_object_key,p.title FROM digital.publications p WHERE p.id=$1 AND p.is_published=true AND (p.is_free=true OR EXISTS(SELECT 1 FROM digital.purchases b WHERE b.publication_id=p.id AND b.user_id=$2 AND b.status='paid'))`,[publicationId,userId]);if(!owns.rowCount)throw new ForbiddenException('Purchase required before download');
  const url=process.env.SUPABASE_URL||'https://xskakpuegnysymbefdmv.supabase.co';const key=process.env.SUPABASE_SERVICE_ROLE_KEY;const bucket=process.env.PUBLICATIONS_STORAGE_BUCKET||'pathfinder-publications';if(!key)throw new ServiceUnavailableException('Private publication storage is not configured');
  const response=await fetch(`${url}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${owns.rows[0].file_object_key.split('/').map(encodeURIComponent).join('/')}`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({expiresIn:300,download:owns.rows[0].title})});if(!response.ok)throw new ServiceUnavailableException('Secure download is temporarily unavailable');const data:any=await response.json();return {downloadUrl:data.signedURL?.startsWith('http')?data.signedURL:`${url}/storage/v1${data.signedURL}`,expiresInSeconds:300};
 }
}
