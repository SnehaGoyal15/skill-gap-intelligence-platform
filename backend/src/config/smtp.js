function getEnvValue(name) {
  const rawValue = process.env[name]

  if (typeof rawValue !== 'string') {
    return undefined
  }

  const cleaned = rawValue.trim().replace(/^['"]|['"]$/g, '')
  if (cleaned === '' || cleaned.toLowerCase() === 'undefined' || cleaned.toLowerCase() === 'null') {
    return undefined
  }

  return cleaned
}

export function getSmtpConfig() {
  return {
    host: getEnvValue('SMTP_HOST'),
    port: Number(getEnvValue('SMTP_PORT') || 587),
    auth: {
      user: getEnvValue('SMTP_USER'),
      pass: getEnvValue('SMTP_PASS') || getEnvValue('SMTP_PASSWORD'),
    },
    from: getEnvValue('SMTP_FROM') || getEnvValue('SMTP_USER'),
  }
}
