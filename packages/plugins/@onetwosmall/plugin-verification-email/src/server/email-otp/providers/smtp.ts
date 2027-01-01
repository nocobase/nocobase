/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { EmailProvider } from './index';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

export type SMTPProviderOptions = {
  host?: string;
  port?: number;
  secure?: boolean;
  user?: string;
  pass?: string;
};

export class SMTPProvider extends EmailProvider {
  private transporter: Transporter;

  constructor(options: SMTPProviderOptions) {
    super(options);
    this.transporter = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      secure: options.secure,
      auth: {
        user: options.user,
        pass: options.pass,
      },
    });
  }

  async send(receiver: string, data: { [key: string]: any }): Promise<any> {
    const { code, expiresIn } = data;
    let { subject, html } = this.options;

    // Replace template variables
    const replacements: Record<string, string | number> = {
      code,
      expires: Math.ceil(expiresIn / 60), // minutes
    };

    subject = subject.replace(/\[(\w+)\]/g, (match: string, key: string) =>
      key in replacements ? String(replacements[key]) : match,
    );
    html = html.replace(/\[(\w+)\]/g, (match: string, key: string) =>
      key in replacements ? String(replacements[key]) : match,
    );

    const mailOptions = {
      from: this.options.from,
      to: receiver,
      subject,
      html,
    };
    return await this.transporter.sendMail(mailOptions);
  }
}
