import { Controller, Get } from '@nestjs/common';
@Controller('counselling') export class CounsellingController { @Get('services') services(){return [{key:'individual',name:'Individual Counselling'},{key:'marriage_family',name:'Marriage and Family Support'},{key:'student',name:'Student Wellbeing and Guidance'},{key:'substance_use',name:'Substance-use Prevention and Recovery Support'}];} }
