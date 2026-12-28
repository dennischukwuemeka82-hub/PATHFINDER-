import { Injectable, Logger, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { DatabaseService } from '../../common/database.module';
import { decryptFromOutbox } from '../../common/crypto';

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
 private readonly logger=new Logger(NotificationsService.name); private timer?:NodeJS.Timeout; private running=false;
 constructor(private readonly db:DatabaseService){}
 onModuleInit(){ if(process.env.OUTBOX_WORKER_ENABLED==='true'){ this.timer=setInterval(()=>void this.processBatch(),5000); void this.processBatch(); } }
 onModuleDestroy(){ if(this.timer)clearInterval(this.timer); }
 async sendWhatsAppTemplate(to:string,templateName:string,parameter:string){
  const token=process.env.WHATSAPP_ACCESS_TOKEN, phoneId=process.env.WHATSAPP_PHONE_NUMBER_ID, version=process.env.WHATSAPP_GRAPH_API_VERSION;
  if(!token||!phoneId||!version)throw new ServiceUnavailableException('WhatsApp Cloud API credentials/version are not configured');
  const response=await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to,type:'template',template:{name:templateName,language:{code:process.env.WHATSAPP_TEMPLATE_LANGUAGE||'en'},components:[{type:'body',parameters:[{type:'text',text:parameter}]}]}})});
  const payload:any=await response.json().catch(()=>null); if(!response.ok||!payload?.messages?.[0]?.id)throw new Error('WhatsApp provider rejected the template message'); return payload.messages[0].id as string;
 }
 async processBatch(){
  if(this.running)return; this.running=true;
  try{
   const c=await this.db.pool.connect(); let jobs:any[]=[];
   try{await c.query('BEGIN'); const q=await c.query(`SELECT id,event_type,payload,attempts FROM operations.outbox_events WHERE published_at IS NULL AND available_at<=now() AND attempts<10 ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 10`); jobs=q.rows;
    for(const j of jobs) await c.query(`UPDATE operations.outbox_events SET attempts=attempts+1,available_at=now()+interval '5 minutes' WHERE id=$1`,[j.id]); await c.query('COMMIT');
   }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
   for(const job of jobs){
    try{const message=JSON.parse(decryptFromOutbox(job.payload)); let template:string,parameter:string;
     if(job.event_type==='membership.activation_code_delivery'){template=process.env.WHATSAPP_ACTIVATION_TEMPLATE||'pathfinder_membership_code';parameter=String(message.code);}
     else if(job.event_type==='auth.pin_setup_delivery'){template=process.env.WHATSAPP_PIN_SETUP_TEMPLATE||'pathfinder_pin_setup';parameter=String(message.token);}
     else {this.logger.warn(`No WhatsApp handler for outbox event ${job.event_type}`);await this.db.query("UPDATE operations.outbox_events SET last_error_code='UNSUPPORTED_EVENT',attempts=10 WHERE id=$1",[job.id]);continue;}
     const providerId=await this.sendWhatsAppTemplate(message.to,template,parameter);
     await this.db.query('UPDATE operations.outbox_events SET published_at=now(),last_error_code=NULL WHERE id=$1',[job.id]);
     this.logger.log(`WhatsApp notification accepted by provider: ${providerId}`);
    }catch(e){const delay=Math.min(3600,Math.pow(2,Number(job.attempts||0)+1)*15);await this.db.query("UPDATE operations.outbox_events SET available_at=now()+make_interval(secs=>$2),last_error_code='DELIVERY_FAILED' WHERE id=$1",[job.id,delay]).catch(()=>undefined);this.logger.error('Outbox delivery attempt failed; retry scheduled');}
   }
  }catch(e){this.logger.error('Outbox batch could not be processed');}finally{this.running=false;}
 }
}
