import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import asyncHandler from '../utils/asyncHandler.js'
import generateOtp from '../utils/generateOtp.js'
import generateToken from '../utils/generateToken.js'
import sendEmail from '../utils/sendEmail.js'

const OTP_TTL_MINUTES = 10

function sanitizeUser(user) {
  if (!user) {
    return null
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

function buildOtpEmail(name, otp, purpose) {
  const subject = purpose === 'login' ? 'Your SGIP login OTP' : 'Verify your SGIP account'
  const actionText =
    purpose === 'login'
      ? 'Use the OTP below to complete your sign in.'
      : 'Use the OTP below to verify your new SGIP account.'

  return {
    subject,
    text: `${actionText}\n\nOTP: ${otp}\n\nThis code expires in ${OTP_TTL_MINUTES} minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <h2 style="margin-bottom: 12px;">Hello ${name},</h2>
        <p>${actionText}</p>
        <div style="margin: 24px 0; padding: 16px 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; display: inline-block;">
          <span style="font-size: 28px; font-weight: 700; letter-spacing: 0.2em;">${otp}</span>
        </div>
        <p>This OTP expires in ${OTP_TTL_MINUTES} minutes.</p>
      </div>
    `,
  }
}

async function sendOtpEmail(user, otp, purpose) {
  const email = buildOtpEmail(user.name, otp, purpose)

  console.log('Sending OTP email:', {
    to: user.email,
    purpose,
    subject: email.subject,
  })

  await sendEmail({
    to: user.email,
    subject: email.subject,
    text: email.text,
    html: email.html,
  })
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body ?? {}
  console.log('Register request received:', {
    name,
    email,
    role,
    hasPassword: Boolean(password),
  })

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400)
  }

  const normalizedEmail = String(email).trim().toLowerCase()
  const existingUser = await User.findOne({ email: normalizedEmail })

  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409)
  }

  const otp = generateOtp()
  const otpExpiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000)
  const hashedOtp = await bcrypt.hash(otp, 10)
  const hashedPassword = await bcrypt.hash(password, 10)

  const user = await User.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
    role: role ?? 'Student',
    isEmailVerified: false,
    otp: hashedOtp,
    otpExpiresAt,
    status: 'Active',
  })

  try {
    await sendOtpEmail(user, otp, 'register')
  } catch (error) {
    console.error('Register OTP email failed:', error)
    await User.findByIdAndDelete(user._id)
    throw new AppError(
      `Unable to send verification email. ${error.message}`,
      502,
    )
  }

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please verify the OTP sent to your email.',
    data: {
      email: user.email,
      expiresAt: otpExpiresAt,
    },
  })
})

export const verifyRegisterOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body ?? {}

  if (!email || !otp) {
    throw new AppError('Email and OTP are required.', 400)
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() })

  if (!user) {
    throw new AppError('User not found.', 404)
  }

  if (!user.otp || !user.otpExpiresAt) {
    throw new AppError('No OTP found for this user.', 400)
  }

  if (user.otpExpiresAt.getTime() < Date.now()) {
    throw new AppError('OTP has expired. Please request a new one.', 400)
  }

  const isValidOtp = await bcrypt.compare(String(otp), user.otp)

  if (!isValidOtp) {
    throw new AppError('Invalid OTP.', 400)
  }

  user.isEmailVerified = true
  user.otp = null
  user.otpExpiresAt = null
  await user.save({ validateBeforeSave: false })

  const token = generateToken(user._id, user.role)

  res.status(200).json({
    success: true,
    message: 'Email verified successfully.',
    token,
    user: sanitizeUser(user),
  })
})

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body ?? {}

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400)
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() })

  if (!user) {
    throw new AppError('Invalid email or password.', 401)
  }

  if (!user.isEmailVerified) {
    throw new AppError('Please verify your email before logging in.', 403)
  }

  const isPasswordValid = await bcrypt.compare(password, user.password)

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401)
  }

  if (user.status !== 'Active') {
    throw new AppError('Account is not active.', 403)
  }

  const otp = generateOtp()
  const otpExpiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000)
  user.otp = await bcrypt.hash(otp, 10)
  user.otpExpiresAt = otpExpiresAt
  await user.save({ validateBeforeSave: false })

  try {
    await sendOtpEmail(user, otp, 'login')
  } catch (error) {
    console.error('Login OTP email failed:', error)
    user.otp = null
    user.otpExpiresAt = null
    await user.save({ validateBeforeSave: false })

    throw new AppError(
      `Unable to send login OTP email. ${error.message}`,
      502,
    )
  }

  res.status(200).json({
    success: true,
    message: 'Login OTP sent to your email.',
    data: {
      email: user.email,
      expiresAt: otpExpiresAt,
    },
  })
})

export const verifyLoginOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body ?? {}

  if (!email || !otp) {
    throw new AppError('Email and OTP are required.', 400)
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() })

  if (!user) {
    throw new AppError('User not found.', 404)
  }

  if (!user.otp || !user.otpExpiresAt) {
    throw new AppError('No OTP found for this user.', 400)
  }

  if (user.otpExpiresAt.getTime() < Date.now()) {
    throw new AppError('OTP has expired. Please log in again.', 400)
  }

  const isValidOtp = await bcrypt.compare(String(otp), user.otp)

  if (!isValidOtp) {
    throw new AppError('Invalid OTP.', 400)
  }

  user.otp = null
  user.otpExpiresAt = null
  await user.save({ validateBeforeSave: false })

  const token = generateToken(user._id, user.role)

  res.status(200).json({
    success: true,
    message: 'Login verified successfully.',
    token,
    user: sanitizeUser(user),
  })
})

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  })
})

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'role', 'status', 'isEmailVerified']
  const updates = {}

  for (const field of allowedFields) {
    if (req.body?.[field] !== undefined) {
      updates[field] = req.body[field]
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  }).select('-password')

  if (!user) {
    throw new AppError('User not found.', 404)
  }

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(user),
  })
})
