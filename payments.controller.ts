import { Body, Controller, Headers, Param, Post, Req } from '@nestjs/common';
import { IsEmail, IsUUID } from 'class-validator';
import { RawBodyRequest } from '@nestjs/common';
import { Request } from 'express';
import { PaymentsService } from './payments.service';

class InitializePaymentDto {
  @IsUUID() applicationId!: string;
  @IsEmail() email!: string;
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('initialize')
  initialize(@Body() body: InitializePaymentDto) {
    return this.payments.initialize(body);
  }

  // Provider is part of the URL so additional gateways can expose their own webhook route.
  @Post('webhooks/:provider')
  webhook(
    @Param('provider') provider: string,
    @Headers('x-paystack-signature') paystackSignature: string,
    @Headers('x-payment-signature') genericSignature: string,
    @Body() body: any,
    @Req() req: RawBodyRequest<Request>,
  ) {
    return this.payments.handleWebhook(provider, paystackSignature || genericSignature, req.rawBody, body);
  }
}
