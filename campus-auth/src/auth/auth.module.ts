import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AccessTokenGuard } from './access-token.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [JwtModule.register({})], // secrets are passed on each sign/verify call
  controllers: [AuthController],
  providers: [AuthService, UsersService, AccessTokenGuard],
})
export class AuthModule {}
