
const nodemailer = require('nodemailer')

// Safely display dynamic content in HTML emails
const escapeHtml = (value = '') => {
  return String(value).replace(/[&<>"']/g, character => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }

    return entities[character]
  })
}

const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    throw new Error('Email credentials are not configured.')
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  })
}

// ================================
// PARENT EMAIL NOTIFICATIONS
// ================================

const sendParentNotification = async ({
  email,
  learnerName,
  referenceNumber,
  type,
  status,
  outstandingDocuments = []
}) => {
  const transporter = createTransporter()

  const safeLearnerName = escapeHtml(learnerName)
  const safeReference = escapeHtml(referenceNumber)

  let subject = ''
  let heading = ''
  let message = ''
  let plainText = ''

  switch (type) {
    case 'application_received':
      subject = 'Application Received | Masibambane College'
      heading = 'Application Successfully Received'
      message = `
        <p>Dear Parent/Guardian,</p>
        <p>We are pleased to confirm that we have successfully received the application for <strong>${safeLearnerName}</strong>.</p>
        <p>Your application has been recorded in our admissions system.</p>
        <p>We will keep you informed of any progress or additional requirements.</p>
      `
      plainText = `Dear Parent/Guardian,

We have successfully received the application for ${learnerName}.

Application reference: ${referenceNumber}

We will keep you informed of any updates.

Kind regards,
Masibambane College`
      break

    case 'status_update': {
      const safeStatus = escapeHtml(status)

      subject = `Application Status Update | ${status}`
      heading = 'Application Status Update'
      message = `
        <p>Dear Parent/Guardian,</p>
        <p>The application for <strong>${safeLearnerName}</strong> has been updated.</p>
        <p>Please see the current application status below.</p>
        <div style="background-color:#f5f6f8; border-left:4px solid #D4A017; padding:15px; margin:20px 0;">
          <p style="margin:0; color:#666; font-size:13px;">CURRENT APPLICATION STATUS</p>
          <p style="margin:8px 0 0; color:#1B2A4A; font-size:20px; font-weight:bold;">${safeStatus}</p>
        </div>
        <p>We will contact you if any further information or action is required.</p>
      `
      plainText = `Dear Parent/Guardian,

The application for ${learnerName} has been updated.

Current application status: ${status}

Application reference: ${referenceNumber}

Kind regards,
Masibambane College`
      break
    }

    case 'outstanding_documents': {
      const safeDocuments = outstandingDocuments
        .map(document => escapeHtml(document))

      subject = 'Additional Documents Required | Masibambane College'
      heading = 'Additional Documents Required'
      message = `
        <p>Dear Parent/Guardian,</p>
        <p>We are currently reviewing the application for <strong>${safeLearnerName}</strong>.</p>
        <p>To continue processing the application, we require the following documents:</p>
        <div style="background-color:#f5f6f8; padding:18px; margin:20px 0; border-radius:5px;">
          <ul style="margin:0; padding-left:20px; color:#333; line-height:2;">
            ${safeDocuments.map(document => `<li>${document}</li>`).join('')}
          </ul>
        </div>
        <p>Please arrange to submit the outstanding documents to the school.</p>
        <p>Thank you for your cooperation.</p>
      `
      plainText = `Dear Parent/Guardian,

Additional documents are required for the application of ${learnerName}.

Required documents:
${outstandingDocuments.map(document => `- ${document}`).join('\n')}

Application reference: ${referenceNumber}

Please submit the outstanding documents to the school.

Kind regards,
Masibambane College`
      break
    }

    default:
      throw new Error('Invalid parent notification type.')
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <body style="margin:0; padding:0; background-color:#f1f3f6; font-family:Arial,Helvetica,sans-serif; color:#333333;">
        <div style="display:none; max-height:0; overflow:hidden;">
          ${escapeHtml(subject)}
        </div>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f3f6; padding:30px 10px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px; background-color:#ffffff; border-radius:8px; overflow:hidden;">
                <tr>
                  <td style="background-color:#1B2A4A; padding:30px 25px; text-align:center;">
                    <h1 style="margin:0; color:#ffffff; font-size:25px; letter-spacing:1px;">
                      MASIBAMBANE COLLEGE
                    </h1>
                    <p style="margin:10px 0 0; color:#D4A017; font-size:13px; letter-spacing:2px;">
                      ADMISSIONS DEPARTMENT
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="height:5px; background-color:#D4A017;"></td>
                </tr>

                <tr>
                  <td style="padding:35px 30px;">
                    <h2 style="margin:0 0 22px; color:#1B2A4A; font-size:22px;">
                      ${heading}
                    </h2>

                    ${message}

                    <div style="background-color:#f5f6f8; border:1px solid #e5e7eb; padding:18px; margin-top:25px; border-radius:5px;">
                      <p style="margin:0 0 8px; color:#666666; font-size:12px; letter-spacing:1px;">
                        APPLICATION REFERENCE NUMBER
                      </p>
                      <p style="margin:0; color:#1B2A4A; font-size:19px; font-weight:bold; letter-spacing:1px;">
                        ${safeReference}
                      </p>
                    </div>

                    <p style="margin-top:30px; line-height:1.6;">
                      Kind regards,<br>
                      <strong style="color:#1B2A4A;">Masibambane College</strong><br>
                      <span style="font-size:13px; color:#777777;">Admissions Department</span>
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="background-color:#1B2A4A; padding:20px 25px; text-align:center;">
                    <p style="margin:0; color:#ffffff; font-size:12px;">
                      Masibambane College
                    </p>
                    <p style="margin:8px 0 0; color:#cbd2df; font-size:11px;">
                      This is an automated notification regarding your learner's application.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `

  await transporter.sendMail({
    from: `"Masibambane College" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    text: plainText,
    html
  })
}

// ================================
// SPONSOR EMAIL NOTIFICATIONS
// ================================

const sendSponsorNotification = async ({
  email,
  contactPerson,
  organizationName,
  referenceNumber,
  type,
  status,
  responseMessage
}) => {
  const transporter = createTransporter()

  const safeContact = escapeHtml(contactPerson)
  const safeOrganization = escapeHtml(organizationName)
  const safeReference = escapeHtml(referenceNumber)

  let subject = ''
  let heading = ''
  let message = ''
  let plainText = ''

  switch (type) {
    case 'enquiry_received':
      subject = 'Partnership Enquiry Received | Masibambane College'
      heading = 'Thank You for Your Interest in Partnering With Us'

      message = `
        <p>Dear ${safeContact},</p>
        <p>Thank you for expressing interest in partnering with <strong>Masibambane College</strong>.</p>
        <p>We have successfully received your partnership enquiry on behalf of <strong>${safeOrganization}</strong>.</p>
        <p>Our school team will review the information you provided and contact you regarding the next steps.</p>
        <p>We appreciate your interest in supporting education and creating opportunities for our learners.</p>
      `

      plainText = `Dear ${contactPerson},

Thank you for expressing interest in partnering with Masibambane College.

We have successfully received your partnership enquiry on behalf of ${organizationName}.

Enquiry reference: ${referenceNumber}

Our school team will review your enquiry and contact you regarding the next steps.

We appreciate your interest in supporting our learners.

Kind regards,
Masibambane College`
      break

    case 'status_update': {
      const safeStatus = escapeHtml(status)
      const safeResponse = responseMessage
        ? escapeHtml(responseMessage).replace(/\r?\n/g, '<br>')
        : ''

      subject = `Partnership Enquiry Update | ${status} | Masibambane College`
      heading = 'Partnership Enquiry Status Update'

      message = `
        <p>Dear ${safeContact},</p>
        <p>Thank you for your interest in partnering with Masibambane College on behalf of <strong>${safeOrganization}</strong>.</p>
        <p>We would like to inform you that your partnership enquiry has been updated.</p>

        <div style="background-color:#f5f6f8; border-left:4px solid #D4A017; padding:18px; margin:20px 0;">
          <p style="margin:0; color:#666; font-size:12px; letter-spacing:1px;">CURRENT ENQUIRY STATUS</p>
          <p style="margin:8px 0 0; color:#1B2A4A; font-size:20px; font-weight:bold;">${safeStatus}</p>
        </div>

        ${safeResponse ? `
          <div style="background-color:#f5f6f8; padding:18px; margin:20px 0; border-radius:5px;">
            <p style="margin:0 0 10px; color:#1B2A4A; font-weight:bold;">Message from the school</p>
            <p style="margin:0; line-height:1.7;">${safeResponse}</p>
          </div>
        ` : ''}

        <p>Thank you for considering supporting Masibambane College and our learners.</p>
      `

      plainText = `Dear ${contactPerson},

Your partnership enquiry for ${organizationName} has been updated.

Current enquiry status: ${status}

${responseMessage ? `Message from the school:\n${responseMessage}\n` : ''}
Enquiry reference: ${referenceNumber}

Thank you for considering supporting Masibambane College.

Kind regards,
Masibambane College`
      break
    }

    default:
      throw new Error('Invalid sponsor notification type.')
  }

  const html = `
    <!DOCTYPE html>
    <html>
      <body style="margin:0; padding:0; background-color:#f1f3f6; font-family:Arial,Helvetica,sans-serif; color:#333333;">

        <div style="display:none; max-height:0; overflow:hidden;">
          ${escapeHtml(subject)}
        </div>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f3f6; padding:30px 10px;">
          <tr>
            <td align="center">

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px; background-color:#ffffff; border-radius:8px; overflow:hidden;">

                <tr>
                  <td style="background-color:#1B2A4A; padding:30px 25px; text-align:center;">
                    <h1 style="margin:0; color:#ffffff; font-size:25px; letter-spacing:1px;">
                      MASIBAMBANE COLLEGE
                    </h1>
                    <p style="margin:10px 0 0; color:#D4A017; font-size:13px; letter-spacing:2px;">
                      PARTNERSHIP DEPARTMENT
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="height:5px; background-color:#D4A017;"></td>
                </tr>

                <tr>
                  <td style="padding:35px 30px;">

                    <h2 style="margin:0 0 22px; color:#1B2A4A; font-size:22px;">
                      ${heading}
                    </h2>

                    ${message}

                    <div style="background-color:#f5f6f8; border:1px solid #e5e7eb; padding:18px; margin-top:25px; border-radius:5px;">
                      <p style="margin:0 0 8px; color:#666666; font-size:12px; letter-spacing:1px;">
                        PARTNERSHIP ENQUIRY REFERENCE
                      </p>
                      <p style="margin:0; color:#1B2A4A; font-size:19px; font-weight:bold; letter-spacing:1px;">
                        ${safeReference}
                      </p>
                    </div>

                    <p style="margin-top:30px; line-height:1.6;">
                      Kind regards,<br>
                      <strong style="color:#1B2A4A;">Masibambane College</strong><br>
                      <span style="font-size:13px; color:#777777;">Partnership Department</span>
                    </p>

                  </td>
                </tr>

                <tr>
                  <td style="background-color:#1B2A4A; padding:20px 25px; text-align:center;">
                    <p style="margin:0; color:#ffffff; font-size:12px;">
                      Masibambane College
                    </p>
                    <p style="margin:8px 0 0; color:#cbd2df; font-size:11px;">
                      This is an automated notification regarding your partnership enquiry.
                    </p>
                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </body>
    </html>
  `

  await transporter.sendMail({
    from: `"Masibambane College" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    text: plainText,
    html
  })
}

// ================================
// TEACHER ANNOUNCEMENT NOTIFICATIONS
// ================================

const sendTeacherAnnouncementNotification = async ({
  teachers = [],
  announcement
}) => {
  if (!announcement) {
    throw new Error('Announcement details are required.')
  }

  if (!teachers.length) return

  const transporter = createTransporter()

  const safeTitle = escapeHtml(announcement.title)
  const safeContent = escapeHtml(announcement.content)
    .replace(/\r?\n/g, '<br>')

  const safeCategory = escapeHtml(announcement.category || 'General')
  const safeAudience = escapeHtml(announcement.audience || 'Everyone')

  const subject = `New School Announcement | ${announcement.title}`

  const publishDate = announcement.publishDate
    ? new Date(announcement.publishDate).toLocaleDateString('en-ZA', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : 'Not specified'

  const html = `
    <!DOCTYPE html>
    <html>
      <body style="margin:0; padding:0; background-color:#f1f3f6; font-family:Arial,Helvetica,sans-serif; color:#333333;">

        <div style="display:none; max-height:0; overflow:hidden;">
          ${escapeHtml(subject)}
        </div>

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f3f6; padding:30px 10px;">
          <tr>
            <td align="center">

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px; background-color:#ffffff; border-radius:8px; overflow:hidden;">

                <tr>
                  <td style="background-color:#1B2A4A; padding:30px 25px; text-align:center;">
                    <h1 style="margin:0; color:#ffffff; font-size:25px; letter-spacing:1px;">
                      MASIBAMBANE COLLEGE
                    </h1>
                    <p style="margin:10px 0 0; color:#D4A017; font-size:13px; letter-spacing:2px;">
                      STAFF COMMUNICATION
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="height:5px; background-color:#D4A017;"></td>
                </tr>

                <tr>
                  <td style="padding:35px 30px;">

                    <h2 style="margin:0 0 22px; color:#1B2A4A; font-size:22px;">
                      New School Announcement
                    </h2>

                    <p>Dear Teacher,</p>

                    <p>A new announcement has been published by the school administration.</p>

                    <div style="background-color:#f5f6f8; border-left:4px solid #D4A017; padding:20px; margin:22px 0;">

                      <p style="margin:0 0 10px; color:#777777; font-size:12px; letter-spacing:1px;">
                        ${safeCategory.toUpperCase()} ANNOUNCEMENT
                      </p>

                      <h2 style="margin:0 0 15px; color:#1B2A4A; font-size:21px;">
                        ${safeTitle}
                      </h2>

                      <p style="margin:0; line-height:1.8; color:#333333;">
                        ${safeContent}
                      </p>

                    </div>

                    <p style="color:#555555; font-size:13px;">
                      <strong>Audience:</strong> ${safeAudience}<br>
                      <strong>Publication date:</strong> ${escapeHtml(publishDate)}
                    </p>

                    <p>Please log in to the school staff portal to view the latest school announcements.</p>

                    <p style="margin-top:30px; line-height:1.6;">
                      Kind regards,<br>
                      <strong style="color:#1B2A4A;">Masibambane College</strong><br>
                      <span style="font-size:13px; color:#777777;">School Administration</span>
                    </p>

                  </td>
                </tr>

                <tr>
                  <td style="background-color:#1B2A4A; padding:20px 25px; text-align:center;">
                    <p style="margin:0; color:#ffffff; font-size:12px;">
                      Masibambane College
                    </p>
                    <p style="margin:8px 0 0; color:#cbd2df; font-size:11px;">
                      This is an automated staff notification. Please do not reply to this email.
                    </p>
                  </td>
                </tr>

              </table>

            </td>
          </tr>
        </table>

      </body>
    </html>
  `

  const plainText = `Dear Teacher,

A new announcement has been published by Masibambane College.

${announcement.title}

Category: ${announcement.category || 'General'}
Audience: ${announcement.audience || 'Everyone'}
Publication date: ${publishDate}

${announcement.content}

Please log in to the school staff portal to view the latest school announcements.

Kind regards,
Masibambane College
School Administration`

  const results = await Promise.allSettled(
    teachers
      .filter(teacher => teacher.email)
      .map(teacher =>
        transporter.sendMail({
          from: `"Masibambane College" <${process.env.EMAIL_USER}>`,
          to: teacher.email,
          subject,
          text: plainText,
          html
        })
      )
  )

  const failedEmails = results.filter(
    result => result.status === 'rejected'
  )

  if (failedEmails.length > 0) {
    console.error(
      `${failedEmails.length} teacher announcement email(s) failed to send.`
    )
  }

  return {
    sent: results.length - failedEmails.length,
    failed: failedEmails.length
  }
}


const sendTeacherSchoolDocumentNotification = async ({
  teachers = [],
  document,
  action = 'uploaded'
}) => {
  if (!document) {
    throw new Error('School document details are required.')
  }

  if (!teachers.length) return

  const transporter = createTransporter()

  const safeTitle = escapeHtml(document.title)
  const safeCategory = escapeHtml(document.category || 'Other')
  const safeDescription = escapeHtml(document.description || 'No description provided.')
  const safeFilename = escapeHtml(document.originalName || 'School document')

  const actionText = action === 'updated' ? 'updated' : 'uploaded'

  const subject = `School Document ${actionText === 'updated' ? 'Updated' : 'Uploaded'} | ${document.title}`

  const html = `
    <!DOCTYPE html>
    <html>
      <body style="margin:0; padding:0; background-color:#f1f3f6; font-family:Arial,Helvetica,sans-serif; color:#333333;">

        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f3f6; padding:30px 10px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px; background-color:#ffffff; border-radius:8px; overflow:hidden;">

                <tr>
                  <td style="background-color:#1B2A4A; padding:30px 25px; text-align:center;">
                    <h1 style="margin:0; color:#ffffff; font-size:25px;">
                      MASIBAMBANE COLLEGE
                    </h1>
                    <p style="margin:10px 0 0; color:#D4A017; font-size:13px; letter-spacing:2px;">
                      STAFF DOCUMENT NOTIFICATION
                    </p>
                  </td>
                </tr>

                <tr>
                  <td style="height:5px; background-color:#D4A017;"></td>
                </tr>

                <tr>
                  <td style="padding:35px 30px;">

                    <h2 style="color:#1B2A4A;">
                      School Document ${actionText === 'updated' ? 'Updated' : 'Uploaded'}
                    </h2>

                    <p>Dear Teacher,</p>

                    <p>The school administration has ${actionText} a document on the staff portal.</p>

                    <div style="background-color:#f5f6f8; border-left:4px solid #D4A017; padding:20px; margin:22px 0;">

                      <p style="margin:0 0 10px; color:#777777; font-size:12px; letter-spacing:1px;">
                        ${safeCategory.toUpperCase()}
                      </p>

                      <h2 style="margin:0 0 15px; color:#1B2A4A; font-size:21px;">
                        ${safeTitle}
                      </h2>

                      <p style="line-height:1.7;">
                        ${safeDescription}
                      </p>

                      <p style="font-size:13px;">
                        <strong>File:</strong> ${safeFilename}
                      </p>

                    </div>

                    <p>Please log in to the Masibambane College staff portal to view or download this document.</p>

                    <p style="margin-top:30px; line-height:1.6;">
                      Kind regards,<br>
                      <strong style="color:#1B2A4A;">Masibambane College</strong><br>
                      <span style="font-size:13px; color:#777777;">School Administration</span>
                    </p>

                  </td>
                </tr>

                <tr>
                  <td style="background-color:#1B2A4A; padding:20px 25px; text-align:center;">
                    <p style="margin:0; color:#ffffff; font-size:12px;">
                      Masibambane College
                    </p>
                    <p style="margin:8px 0 0; color:#cbd2df; font-size:11px;">
                      This is an automated staff notification. Please do not reply.
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>

      </body>
    </html>
  `

  const plainText = `Dear Teacher,

A school document has been ${actionText} by the school administration.

Title: ${document.title}
Category: ${document.category || 'Other'}
Description: ${document.description || 'No description provided.'}
File: ${document.originalName || 'School document'}

Please log in to the Masibambane College staff portal to view or download this document.

Kind regards,
Masibambane College
School Administration`

  const results = await Promise.allSettled(
    teachers
      .filter(teacher => teacher.email)
      .map(teacher =>
        transporter.sendMail({
          from: `"Masibambane College" <${process.env.EMAIL_USER}>`,
          to: teacher.email,
          subject,
          text: plainText,
          html
        })
      )
  )

  const failedEmails = results.filter(
    result => result.status === 'rejected'
  )

  if (failedEmails.length > 0) {
    console.error(
      `${failedEmails.length} school document notification email(s) failed.`
    )
  }

  return {
    sent: results.length - failedEmails.length,
    failed: failedEmails.length
  }
}


const sendTeacherAbsenceNotification = async ({
  administrators = [],
  teacher,
  report
}) => {
  if (!teacher || !report) {
    throw new Error('Teacher and absence report details are required.')
  }

  const recipients = administrators.filter(admin => admin.email)

  if (!recipients.length) {
    return { sent: 0, failed: 0 }
  }

  const transporter = createTransporter()

  const teacherName = `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim() || 'Teacher'

  const formatDate = value => {
    if (!value) return 'Not specified'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return 'Not specified'

    return date.toLocaleDateString('en-ZA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  const startDate = formatDate(report.startDate)
  const endDate = formatDate(report.endDate)

  const subject = `Teacher Absence Report | ${teacherName}`

  const html = `
    <!DOCTYPE html>
    <html>
      <body style="font-family:Arial,sans-serif;color:#333;background:#f1f3f6;padding:25px;">
        <div style="max-width:600px;margin:auto;background:#fff;padding:30px;border-radius:8px;">
          <h1 style="background:#1B2A4A;color:white;padding:25px;text-align:center;">
            MASIBAMBANE COLLEGE
          </h1>

          <h2 style="color:#1B2A4A;">New Teacher Absence Report</h2>

          <p>Dear School Administrator,</p>
          <p>A teacher has submitted an absence notification.</p>

          <div style="background:#f5f6f8;padding:20px;border-left:4px solid #D4A017;">
            <p><strong>Teacher:</strong> ${escapeHtml(teacherName)}</p>
            <p><strong>Email:</strong> ${escapeHtml(teacher.email || 'Not provided')}</p>
            <p><strong>Absence type:</strong> ${escapeHtml(report.absenceType)}</p>
            <p><strong>Start date:</strong> ${escapeHtml(startDate)}</p>
            <p><strong>End date:</strong> ${escapeHtml(endDate)}</p>
            <p><strong>Reason:</strong><br>${escapeHtml(report.reason).replace(/\r?\n/g, '<br>')}</p>
            <p><strong>Additional notes:</strong><br>${escapeHtml(report.additionalNotes || 'None').replace(/\r?\n/g, '<br>')}</p>
          </div>

          <p>Please log in to the school administration portal to review this report.</p>

          <p>Kind regards,<br><strong>Masibambane College</strong></p>
        </div>
      </body>
    </html>
  `

  const plainText = `New Teacher Absence Report

Teacher: ${teacherName}
Email: ${teacher.email || 'Not provided'}
Absence type: ${report.absenceType}
Start date: ${startDate}
End date: ${endDate}
Reason: ${report.reason}
Additional notes: ${report.additionalNotes || 'None'}

Please log in to the school administration portal to review this report.

Masibambane College`

  const results = await Promise.allSettled(
    recipients.map(admin =>
      transporter.sendMail({
        from: `"Masibambane College" <${process.env.EMAIL_USER}>`,
        to: admin.email,
        subject,
        text: plainText,
        html
      })
    )
  )

  const failedEmails = results.filter(
    result => result.status === 'rejected'
  )

  if (failedEmails.length) {
    console.error(
      `${failedEmails.length} teacher absence notification email(s) failed.`
    )
  }

  return {
    sent: results.length - failedEmails.length,
    failed: failedEmails.length
  }
}


// ================================
// EXPORTS
// ================================


module.exports = {
  sendParentNotification,
  sendSponsorNotification,
  sendTeacherAnnouncementNotification,
  sendTeacherSchoolDocumentNotification,
  sendTeacherAbsenceNotification
}

