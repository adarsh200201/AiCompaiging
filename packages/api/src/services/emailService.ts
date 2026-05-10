import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
}

interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

class EmailService {
  private transporter?: nodemailer.Transporter;
  private readonly fromEmail: string;
  private readonly fromName: string;

  constructor() {
    this.fromEmail = process.env.FROM_EMAIL || 'noreply@campaignai.app';
    this.fromName = process.env.FROM_NAME || 'CampaignAI';
  }

  private getTransporter(): nodemailer.Transporter {
    if (this.transporter) {
      return this.transporter;
    }

    if (process.env.SENDGRID_API_KEY) {
      this.transporter = nodemailer.createTransport({
        host: 'smtp.sendgrid.net',
        port: 587,
        secure: false,
        auth: {
          user: 'apikey',
          pass: process.env.SENDGRID_API_KEY,
        },
      });
    } else if (process.env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
    } else {
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        auth: {
          user: process.env.ETHEREAL_USER || 'dev@ethereal.email',
          pass: process.env.ETHEREAL_PASS || 'devpassword',
        },
      });
      logger.warn('⚠️  No email provider configured. Using Ethereal (dev-only).');
    }

    return this.transporter;
  }

  async send(options: SendEmailOptions): Promise<SendEmailResult> {
    const { to, subject, html, text, from } = options;

    try {
      const transporter = this.getTransporter();
      const info = await transporter.sendMail({
        from: from || `"${this.fromName}" <${this.fromEmail}>`,
        to,
        subject,
        html,
        text: text || this.htmlToText(html),
      });

      logger.info(`Email sent to ${to}: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to send email to ${to}: ${msg}`);
      return { success: false, error: msg };
    }
  }

  async sendPasswordReset(to: string, resetToken: string, firstName: string): Promise<SendEmailResult> {
    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

    return this.send({
      to,
      subject: 'Reset Your CampaignAI Password',
      html: `
        <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; background: #080c14; color: #f1f5f9; padding: 40px; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="background: linear-gradient(135deg, #6366f1, #06b6d4); width: 48px; height: 48px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-size: 24px;">⚡</div>
            <h1 style="margin: 16px 0 0; font-size: 24px;">CampaignAI</h1>
          </div>
          <h2 style="font-size: 20px; margin-bottom: 12px;">Hi ${firstName},</h2>
          <p style="color: #94a3b8; line-height: 1.6; margin-bottom: 24px;">
            We received a request to reset your password. Click the button below to create a new one.
            This link expires in <strong style="color: #f1f5f9;">1 hour</strong>.
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetUrl}" style="background: linear-gradient(135deg, #6366f1, #4f46e5); color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 16px; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p style="color: #475569; font-size: 13px; text-align: center;">
            If you didn't request this, you can safely ignore this email.<br/>
            <a href="${resetUrl}" style="color: #6366f1;">${resetUrl}</a>
          </p>
        </div>
      `,
    });
  }

  async sendWelcome(to: string, firstName: string): Promise<SendEmailResult> {
    const loginUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/login`;

    return this.send({
      to,
      subject: 'Welcome to CampaignAI 🚀',
      html: `
        <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; background: #080c14; color: #f1f5f9; padding: 40px; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="background: linear-gradient(135deg, #6366f1, #06b6d4); width: 48px; height: 48px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-size: 24px;">⚡</div>
            <h1 style="margin: 16px 0 0; font-size: 24px;">CampaignAI</h1>
          </div>
          <h2 style="font-size: 22px; margin-bottom: 12px;">Welcome aboard, ${firstName}! 🎉</h2>
          <p style="color: #94a3b8; line-height: 1.6; margin-bottom: 24px;">
            Your account is ready. Start creating intelligent campaigns that reach the right audience at the right time.
          </p>
          <div style="background: #111827; border: 1px solid rgba(255,255,255,0.07); border-radius: 12px; padding: 24px; margin-bottom: 24px;">
            <h3 style="margin: 0 0 16px; font-size: 16px;">🚀 Get started in 3 steps:</h3>
            <ol style="color: #94a3b8; line-height: 2; margin: 0; padding-left: 20px;">
              <li>Import your contacts (CSV supported)</li>
              <li>Create a template</li>
              <li>Launch your first campaign</li>
            </ol>
          </div>
          <div style="text-align: center;">
            <a href="${loginUrl}" style="background: linear-gradient(135deg, #6366f1, #4f46e5); color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 16px; display: inline-block;">
              Go to Dashboard
            </a>
          </div>
        </div>
      `,
    });
  }

  async sendEmailVerification(to: string, verificationToken: string, firstName: string): Promise<SendEmailResult> {
    const verificationUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email?token=${verificationToken}`;

    return this.send({
      to,
      subject: 'Verify Your CampaignAI Account',
      html: `
        <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; background: #080c14; color: #f1f5f9; padding: 40px; border-radius: 16px;">
          <div style="text-align: center; margin-bottom: 32px;">
            <div style="background: linear-gradient(135deg, #6366f1, #06b6d4); width: 48px; height: 48px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; font-size: 24px;">⚡</div>
            <h1 style="margin: 16px 0 0; font-size: 24px;">CampaignAI</h1>
          </div>
          <h2 style="font-size: 22px; margin-bottom: 12px;">Hi ${firstName},</h2>
          <p style="color: #94a3b8; line-height: 1.6; margin-bottom: 24px;">
            Welcome to CampaignAI! To get started, please verify your email address by clicking the button below.
            This link expires in <strong style="color: #f1f5f9;">24 hours</strong>.
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${verificationUrl}" style="background: linear-gradient(135deg, #6366f1, #4f46e5); color: #fff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 600; font-size: 16px; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          <p style="color: #475569; font-size: 13px; text-align: center;">
            If you didn't create this account, you can safely ignore this email.<br/>
            <a href="${verificationUrl}" style="color: #6366f1;">${verificationUrl}</a>
          </p>
        </div>
      `,
    });
  }

  async sendCampaignEmail(
    to: string,
    subject: string,
    html: string,
    campaignId: string,
    contactId: string,
  ): Promise<SendEmailResult> {
    // Add tracking pixel for open tracking
    const trackingPixel = `<img src="${process.env.API_URL || 'http://localhost:3001'}/api/v1/track/open/${campaignId}/${contactId}" width="1" height="1" style="display:none" />`;
    const htmlWithTracking = html.replace('</body>', `${trackingPixel}</body>`) || html + trackingPixel;

    return this.send({ to, subject, html: htmlWithTracking });
  }

  private htmlToText(html: string): string {
    return html
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
}

// Singleton export
export const emailService = new EmailService();
