import { site } from '@/lib/site';

export type TermItem = {
  title: string;
  body: string;
};

export type FullTermsSection = {
  id: string;
  title: string;
  intro?: string;
  paragraphs?: string[];
  items?: TermItem[];
  bullets?: string[];
};

export const STUDIO_TERMS: TermItem[] = [
  {
    title: 'Booking',
    body: 'Bookings are confirmed upon advance payment. Studio access begins at the scheduled time.',
  },
  {
    title: 'Overtime',
    body: 'Additional usage is charged at the applicable hourly rate, subject to availability.',
  },
  {
    title: 'Equipment',
    body: 'Damage caused by negligence may attract repair or replacement charges.',
  },
  {
    title: 'Cancellation',
    body: 'Communicate cancellations in advance. Rescheduling is subject to availability; same-day cancellations may attract charges.',
  },
  {
    title: 'Custom requirements',
    body: 'Custom sets, additional equipment and editing may attract separate charges.',
  },
  {
    title: 'Taxes',
    body: 'All prices exclude GST. An additional 18% GST will be itemized in the final invoice.',
  },
  {
    title: 'Power backup',
    body: 'Dedicated 5 KW generator with up to eight hours of backup.',
  },
  {
    title: 'Studio conduct',
    body: 'Maintain cleanliness and follow safety guidelines. Food and beverages are permitted only in designated areas. Smoking and prohibited substances are not allowed.',
  },
  {
    title: 'Liability',
    body: 'RAKVIH Digital is not responsible for unattended personal belongings. Clients must ensure crew and guest compliance with safety guidelines.',
  },
];

/** Shown highlighted at the top of the training terms (Terms page and the payment Terms popup). */
export const NO_REFUND_NOTICE = {
  title: 'No refund',
  body: 'All course payments are non-refundable, including the ₹500 seat reservation, registration fees, advance payments and training fees. Please make sure before you pay.',
};

export const TRAINING_TERMS: TermItem[] = [
  {
    title: 'Admission',
    body: 'Admission is confirmed only upon successful payment of the applicable registration or training fees.',
  },
  {
    title: 'Non-Refundable Fee',
    body: 'Once payment is completed, all registration fees, advance payments and training fees are strictly non-refundable in cases of voluntary cancellation, withdrawal, non-attendance or personal reasons, subject to applicable law.',
  },
  {
    title: 'Seat Reservation (₹500)',
    body: 'A seat can be reserved by paying ₹500. This reservation amount is strictly non-refundable and cannot be withdrawn, including if the student does not join, cancels or does not pay the remaining fee. When the student pays the course fee, the ₹500 is deducted from it (for example ₹15,000 − ₹500 = ₹14,500). The reservation applies only to the same student and course it was paid for.',
  },
  {
    title: 'Non-Transferable Fee',
    body: 'Fees paid cannot be transferred to another individual, course or batch without prior management approval.',
  },
  {
    title: 'Payment Policy',
    body: 'Students opting for installments must complete payments within the agreed timelines. Failure to do so may result in suspension of training.',
  },
  {
    title: 'Training Schedule',
    body: 'RAKVIH Digital reserves the right to modify batch timings, trainers and training schedules with reasonable notice.',
  },
  {
    title: 'Attendance',
    body: 'Students must maintain regular attendance and complete the required assignments and practical sessions. Missed classes are not guaranteed replacement sessions.',
  },
  {
    title: 'Discipline',
    body: 'Students must maintain professional conduct. Misconduct or violation of academy policies may result in termination of admission.',
  },
  {
    title: 'Equipment Responsibility',
    body: 'Students shall be responsible for repair or replacement costs arising from damage caused by their negligence or misuse of training equipment.',
  },
  {
    title: 'Training Materials',
    body: 'Unauthorized copying, recording, sharing or commercial use of training materials is strictly prohibited.',
  },
  {
    title: 'Certification',
    body: 'Course completion certificates will be issued upon successful completion of training, assessments and clearance of outstanding fees.',
  },
  {
    title: 'Placement Assistance',
    body: 'RAKVIH Digital does not guarantee employment, internships, freelance projects or salary packages.',
  },
  {
    title: 'Course Cancellation',
    body: 'If RAKVIH Digital cancels a course, appropriate rescheduling, alternative training or refunds shall be provided in accordance with applicable law.',
  },
  {
    title: 'Jurisdiction',
    body: 'All disputes shall be governed by Indian law and subject to the jurisdiction of competent courts in Bengaluru, Karnataka, without restricting statutory consumer rights.',
  },
];

export const FULL_TERMS_SECTIONS: FullTermsSection[] = [
  {
    id: 'about',
    title: 'About these terms',
    paragraphs: [
      `These terms apply to your use of this website, operated by ${site.name}, a division of RAKVIH Solutions Pvt. Ltd., ${site.location}. By using the website you agree to these terms. If you do not agree, please do not use the website.`,
    ],
  },
  {
    id: 'studio',
    title: 'Podcast Studio & Production – Terms & Conditions',
    intro:
      'A Sub-brand of RAKVIH Solutions Private Limited. By booking the studio or production services offered by RAKVIH Digital, clients agree to the following Terms and Conditions:',
    items: STUDIO_TERMS,
  },
  {
    id: 'training',
    title: 'Training – Terms & Conditions',
    intro:
      'A Sub-brand of RAKVIH Solutions Private Limited. By enrolling in any training program offered by RAKVIH Digital, students agree to the following Terms and Conditions:',
    items: TRAINING_TERMS,
  },
  {
    id: 'services',
    title: 'Our services',
    paragraphs: [
      `${site.name} offers creative education and training, a premium podcast studio, media production services and digital technology solutions. Information on this website — including course content, modules, facilities and services — describes what we offer in general and may change over time.`,
    ],
  },
  {
    id: 'enquiries',
    title: 'Enquiries are not bookings',
    paragraphs: [
      'Sending an enquiry through this website or WhatsApp is a request for information. It does not by itself confirm an admission, a studio booking or a production order. Fees, course duration, batch timings, studio rates and availability are confirmed directly by our team, and any admission, booking or project is governed by the terms we share with you at that time.',
    ],
  },
  {
    id: 'courses',
    title: 'Courses and certificates',
    bullets: [
      'Course content, schedules and trainers may be updated to keep training relevant.',
      `Certificates issued are ${site.name} course-completion certificates, unless an external accreditation is expressly stated for a specific course.`,
      'Career guidance and placement assistance are offered subject to available opportunities. We do not guarantee employment, placements or earnings.',
    ],
  },
  {
    id: 'accounts',
    title: 'Student accounts',
    paragraphs: [
      'You are responsible for keeping your login details safe and for activity under your account. Please give accurate information. We may suspend or remove accounts that are misused or that breach these terms.',
    ],
  },
  {
    id: 'your-work',
    title: 'Your projects and content',
    bullets: [
      'You keep ownership of the projects, logos and other content you upload.',
      `By submitting a project for the student showcase, you allow ${site.name} to display it on this website and in related promotion of our academy, with credit where appropriate. You can ask us to remove it at any time.`,
      'You confirm you have the right to upload the content, including any permissions needed from people, brands or music that appear in it.',
      'Do not upload content that is unlawful, misleading, offensive or infringes anyone else’s rights. We may remove such content.',
    ],
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    paragraphs: [
      'Do not misuse the website — for example by attempting to gain unauthorised access, interfering with its security or operation, sending spam or automated enquiries, or copying the site’s content for commercial use without permission.',
    ],
  },
  {
    id: 'ip',
    title: 'Our content',
    paragraphs: [
      'The website’s design, text, graphics and branding, including the RAKVIH name and logo, belong to RAKVIH Solutions Pvt. Ltd. or its licensors. You may view and share pages for personal, non-commercial use. Some images on this website are illustrative and may not show our actual facilities.',
    ],
  },
  {
    id: 'links',
    title: 'Third-party links and services',
    paragraphs: [
      'The website links to services such as WhatsApp and social media platforms. These are run by third parties under their own terms and policies, and we are not responsible for their content or practices.',
    ],
  },
  {
    id: 'liability',
    title: 'Limitation of liability',
    paragraphs: [
      `We work to keep the website accurate and available, but it is provided “as is” and may occasionally contain errors or be unavailable. To the extent permitted by law, ${site.name} is not liable for indirect or consequential loss arising from use of the website. Nothing in these terms limits liability that cannot be limited under applicable law.`,
    ],
  },
  {
    id: 'law',
    title: 'Governing law',
    paragraphs: [
      'These terms are governed by the laws of India. Any dispute will be subject to the jurisdiction of the courts in Bengaluru, Karnataka.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to these terms',
    paragraphs: [
      'We may update these terms from time to time. The “Last updated” date shows the latest version, and continued use of the website means you accept the updated terms.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact us',
    intro: `Questions about these terms? Contact ${site.name}:`,
    bullets: [
      `Bookings & studio phone: ${site.bookingPhone}`,
      `WhatsApp / phone: ${site.whatsappDisplay}`,
      `Email: ${site.email}`,
      `Address: ${site.address}`,
    ],
  },
];
