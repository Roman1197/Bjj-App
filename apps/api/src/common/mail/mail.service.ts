import { Inject, Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { APP_CONFIG } from '../config/config.module';
import type { AppConfig } from '../config/config.schema';

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends email through SMTP_URL (any provider: Postmark, SES, Resend, Mailgun all speak SMTP).
 * Without one, development logs the message so the flow can still be followed, and
 * production logs only that nothing was sent: a reset code must never land in a log.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transport: Transporter | null;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    this.transport = config.SMTP_URL ? createTransport(config.SMTP_URL) : null;
  }

  async send(mail: Mail): Promise<void> {
    if (!this.transport) {
      if (this.config.NODE_ENV === 'production') {
        this.logger.warn(`Email to ${mail.to} not sent: SMTP_URL is not set`);
      } else {
        this.logger.log(
          `Email (SMTP_URL not set, so logged instead) to ${mail.to}: ${mail.subject}\n${mail.text}`,
        );
      }
      return;
    }
    await this.transport.sendMail({ from: this.config.MAIL_FROM, ...mail });
  }
}
