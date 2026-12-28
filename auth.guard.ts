import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { verify } from 'jsonwebtoken';
@Injectable()
export class JwtAuthGuard implements CanActivate {
 canActivate(context: ExecutionContext): boolean {
  const req=context.switchToHttp().getRequest(); const header=req.headers.authorization||'';
  if(!header.startsWith('Bearer ')) throw new UnauthorizedException('Authentication required');
  try { const claims:any=verify(header.slice(7),process.env.JWT_ACCESS_SECRET!,{issuer:'pathfinder-api',audience:'pathfinder-client'}); req.user={id:claims.sub}; return true; }
  catch { throw new UnauthorizedException('Session is invalid or expired'); }
 }
}
