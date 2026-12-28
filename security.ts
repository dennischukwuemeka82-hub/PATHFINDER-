import { createHmac, randomInt, randomBytes } from 'crypto';
export const hashToken=(value:string)=>createHmac('sha256',process.env.OTP_HMAC_SECRET!).update(value).digest('hex');
export const generateOtp=()=>randomInt(0,1_000_000).toString().padStart(6,'0');
export const randomOpaqueToken=()=>randomBytes(32).toString('base64url');
export const normalizePhone=(value:string)=>{const v=value.replace(/[\s()-]/g,'');if(!/^\+[1-9]\d{7,14}$/.test(v))throw new Error('Phone must use E.164 international format, e.g. +2348012345678');return v;};
