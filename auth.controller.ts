import { Body, Controller, Post } from '@nestjs/common'; import { IsString, Matches, MinLength } from 'class-validator'; import { AuthService } from './auth.service';
class RegisterDto { @IsString() @Matches(/^\+[1-9]\d{7,14}$/) phone!:string; @IsString() categoryKey!:string; @IsString() @Matches(/^[A-Z]{2}$/) countryCode!:string; }
class VerifyDto { @IsString() applicationId!:string; @IsString() @Matches(/^\d{6}$/) code!:string; }
class PinDto { @IsString() @MinLength(6) pin!:string; @IsString() setupToken!:string; }
class LoginDto { @IsString() @Matches(/^\+[1-9]\d{7,14}$/) phone!:string; @IsString() @MinLength(6) pin!:string; }
@Controller('auth') export class AuthController { constructor(private readonly auth:AuthService){}
 @Post('register') register(@Body() dto:RegisterDto){return this.auth.register(dto);}
 @Post('verify-phone') verify(@Body() dto:VerifyDto){return this.auth.verifyPhone(dto.applicationId,dto.code);}
 @Post('set-pin') setPin(@Body() dto:PinDto){return this.auth.setPin(dto.setupToken,dto.pin);}
 @Post('login') login(@Body() dto:LoginDto){return this.auth.login(dto.phone,dto.pin);}
}
