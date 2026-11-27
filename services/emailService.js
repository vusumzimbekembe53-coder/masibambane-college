
const nodemailer = require('nodemailer')

const sendTrackingOTP = async (email, otp) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('Email credentials are not configured.')
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',

    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  })

  await transporter.sendMail({
    from: `"Masibambane College" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Your Application Verification Code',

    text: `Your Masibambane College application verification code is ${otp}. It expires in 10 minutes. If you did not request this code, please ignore this email.`,

    html: `
      <div style="font-family: Arial, sans-serif; padding: 25px;">
        <h2 style="color: #1B2A4A;">Masibambane College</h2>
        <p>You requested access to your application tracking information.</p>
        <p>Your verification code is:</p>
        <h1 style="color: #D4A017; letter-spacing: 6px;">${otp}</h1>
        <p>This code expires in 10 minutes.</p>
        <p>If you did not request this code, please ignore this email.</p>
      </div>
    `
  })
}

module.exports = { sendTrackingOTP }
