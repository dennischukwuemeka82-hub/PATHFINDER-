import { Body, Controller, Get, Param, Post, Patch, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsUUID, IsString, IsOptional, IsBoolean, IsInt, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/auth.guard';
import { AdministratorGuard } from '../auth/admin.guard';
import { PublicationsService } from './publications.service';
class BuyPublicationDto { @IsUUID() publicationId!: string; @IsEmail() email!: string; }
class UploadDto { @IsString() kind!: 'publication'|'cover'|'preview'; @IsString() fileName!:string; @IsString() contentType!:string; @IsInt() @Min(1) sizeBytes!:number; }
class PublicationStatusDto { @IsBoolean() publish!:boolean; }
class SavePublicationDto { @IsString() slug!:string; @IsString() title!:string; @IsString() authorName!:string; @IsString() description!:string; @IsString() fileObjectKey!:string; @IsOptional() @IsString() subtitle?:string; @IsOptional() @IsString() category?:string; @IsOptional() @IsString() languageCode?:string; @IsOptional() @IsString() coverObjectKey?:string; @IsOptional() @IsString() previewObjectKey?:string; @IsOptional() @IsString() currency?:string; @IsOptional() @IsInt() @Min(0) priceMinor?:number; @IsOptional() @IsBoolean() isFree?:boolean; @IsOptional() @IsBoolean() publish?:boolean; }
@Controller('publications') export class PublicationsController {
 constructor(private readonly publications:PublicationsService){}
 @Get() catalogue(){return this.publications.catalogue();}
 @Get(':slug') detail(@Param('slug') slug:string){return this.publications.detail(slug);}
 @UseGuards(JwtAuthGuard) @Post('checkout') checkout(@Req() req:any,@Body() body:BuyPublicationDto){return this.publications.checkout(req.user.id,body);}
 @UseGuards(JwtAuthGuard) @Get(':id/download') download(@Req() req:any,@Param('id') id:string){return this.publications.download(req.user.id,id);}
 @UseGuards(JwtAuthGuard) @Get('my/library') library(@Req() req:any){return this.publications.library(req.user.id);}
 @UseGuards(JwtAuthGuard,AdministratorGuard) @Get('admin/overview') adminOverview(){return this.publications.adminOverview();}
 @UseGuards(JwtAuthGuard,AdministratorGuard) @Get('admin/sales') adminSales(){return this.publications.adminSales();}
 @UseGuards(JwtAuthGuard,AdministratorGuard) @Post('admin/upload-url') upload(@Body() body:UploadDto){return this.publications.createUpload(body);}
 @UseGuards(JwtAuthGuard,AdministratorGuard) @Post('admin/publications') save(@Body() body:SavePublicationDto){return this.publications.savePublication(body);}
 @UseGuards(JwtAuthGuard,AdministratorGuard) @Patch('admin/publications/:id/status') status(@Param('id') id:string,@Body() body:PublicationStatusDto){return this.publications.setPublicationStatus(id,body.publish);}
}
