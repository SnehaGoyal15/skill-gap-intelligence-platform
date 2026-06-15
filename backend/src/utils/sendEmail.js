import nodemailer from 'nodemailer'
import { getSmtpConfig } from '../config/smtp.js'

function getMissingSmtpFields(config) {
  const missing = []

  if (!config.host) missing.push('SMTP_HOST')
  if (!config.auth?.user) missing.push('SMTP_USER')
  if (!config.auth?.pass) missing.push('SMTP_PASS')
  if (!config.from) missing.push('SMTP_FROM')

  return missing
}

async function createTransport() {
  const smtpConfig = getSmtpConfig()
  const missingFields = getMissingSmtpFields(smtpConfig)

  if (missingFields.length > 0) {
    console.error('sendEmail missing SMTP config:', {
      missingFields,
      smtpConfig: {
        host: smtpConfig.host,
        port: smtpConfig.port,
        authUser: smtpConfig.auth?.user ? 'configured' : 'missing',
        from: smtpConfig.from,
      },
      env: {
        SMTP_HOST: process.env.SMTP_HOST,
        SMTP_USER: process.env.SMTP_USER,
        SMTP_PASS: process.env.SMTP_PASS,
        SMTP_FROM: process.env.SMTP_FROM,
      },
    })

    throw new Error(
      `SMTP is not configured. Missing values: ${missingFields.join(', ')}.`,
    )
  }

  const transporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.port === 465,
    auth: smtpConfig.auth,
  })

  try {
    await transporter.verify()
    return { transporter, smtpConfig }
  } catch (error) {
    console.error('SMTP transport verification failed:', error && error.message)
    throw new Error(`SMTP verification failed: ${error.message}`)
  }
}

export default async function sendEmail({ to, subject, text, html }) {
  const { transporter, smtpConfig } = await createTransport()

  try {
    await transporter.verify()
  } catch (error) {
    console.error('SMTP verification failed:', error)
    throw new Error(`SMTP verification failed: ${error.message}`)
  }

  try {
    const info = await transporter.sendMail({
      from: smtpConfig.from,
      to,
      subject,
      text,
      html,
    })

    if (process.env.NODE_ENV === 'development') {
      const previewUrl = nodemailer.getTestMessageUrl(info)
      if (previewUrl) {
        console.log('Preview URL:', previewUrl)
      }
    }

    return info
  } catch (error) {
    console.error('SMTP send failed:', error)
    throw new Error(`Failed to send email: ${error.message}`)
  }
}
