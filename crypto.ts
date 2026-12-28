import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
export function encryptForOutbox(value:string):{ciphertext:string;nonce:string;tag:string}{
 const key=Buffer.from(process.env.OUTBOX_ENCRYPTION_KEY||'','base64');
 if(key.length!==32)throw new Error('OUTBOX_ENCRYPTION_KEY must be a base64-encoded 32-byte key');
 const nonce=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',key,nonce);const ciphertext=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);
 return {ciphertext:ciphertext.toString('base64'),nonce:nonce.toString('base64'),tag:cipher.getAuthTag().toString('base64')};
}
export function decryptFromOutbox(value:{ciphertext:string;nonce:string;tag:string}):string{
 const key=Buffer.from(process.env.OUTBOX_ENCRYPTION_KEY||'','base64');
 if(key.length!==32)throw new Error('OUTBOX_ENCRYPTION_KEY must be a base64-encoded 32-byte key');
 const decipher=createDecipheriv('aes-256-gcm',key,Buffer.from(value.nonce,'base64'));
 decipher.setAuthTag(Buffer.from(value.tag,'base64'));
 return Buffer.concat([decipher.update(Buffer.from(value.ciphertext,'base64')),decipher.final()]).toString('utf8');
}
