import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';
import { AppleTokensService } from './apple-tokens.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { OAuthVerifierService } from './oauth-verifier.service';
import { TokensService } from './tokens.service';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({
        secret: config.JWT_SECRET,
        signOptions: { algorithm: 'HS256', issuer: 'bjj-app' },
        verifyOptions: { algorithms: ['HS256'], issuer: 'bjj-app' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, TokensService, OAuthVerifierService, AppleTokensService],
  exports: [TokensService, JwtModule, AppleTokensService],
})
export class AuthModule {}
