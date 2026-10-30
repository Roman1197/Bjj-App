-- Apple sign-ins keep a refresh token so account deletion can revoke them (App Review).
ALTER TABLE "OAuthAccount" ADD COLUMN "refreshToken" TEXT;
ALTER TABLE "OAuthAccount" ADD COLUMN "clientId" TEXT;
