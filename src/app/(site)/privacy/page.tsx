import { Legal, contactLine } from "@/components/site/legal";
import { BRAND } from "@/lib/config";
import { meta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const metadata = meta("Privacy Policy", "How TOPICALLY collects, uses and protects your personal data.", "/privacy");

export default async function Privacy() {
  const s = await getSettings();
  const who = s.legal_name ? `${s.legal_name}, operating ${BRAND},` : BRAND;
  return <Legal title="Privacy Policy" body={`${who} ("we", "us") is the Data Fiduciary for personal data processed through this website. This policy explains our practices in line with the Digital Personal Data Protection Act, 2023 and other applicable Indian law.

## Information we collect
- **Account details:** name, email address, mobile number, password (stored only as a secure hash), and optional college, qualification and course interest.
- **Enquiries:** the details you enter in our enquiry and support forms.
- **Payments:** order amount, status, payment method type and transaction reference. Card numbers, CVV, UPI PINs and banking credentials are handled by our payment gateway and are never stored by us.
- **Learning activity:** lessons viewed and completed, video position, test answers and scores.
- **Technical data:** IP address and browser information used to keep your sessions secure and prevent abuse.

## How we use it
- To create and secure your account and deliver the courses you enrol in.
- To process payments, issue receipts and handle refunds.
- To respond to enquiries and support requests.
- To send service messages such as verification links, receipts, class reminders and test notices.
- To send promotional updates or WhatsApp messages only if you opt in.
- To prevent fraud and meet legal, tax and accounting obligations.

We process personal data on the basis of your consent or for legitimate uses permitted by law. You can change your communication preferences at any time in your profile.

## Sharing
We do not sell personal data. We share only what is necessary with service providers that host the platform, store files and video, deliver email and WhatsApp messages, and process payments (Razorpay). We may disclose data when required by law.

## Cookies
We use an essential cookie to keep you signed in. Optional analytics cookies are used only with your consent.

## Retention
We keep account and learning data while your account is active. When you delete your account, we erase or anonymise your personal data. Payment and invoice records are retained for as long as tax and accounting laws require.

## Your rights
You may access, correct, update or erase your personal data, withdraw consent, and nominate another person to exercise your rights. From your profile you can edit your details, download a copy of your data and delete your account. For anything else, ${contactLine(s)}.

## Children
This platform is intended for students in higher education and adults. If you are under 18, please use it only with the verifiable consent of a parent or guardian.

## Security
We protect data with encrypted connections, hashed passwords, role-based access controls and audit logging. If a personal data breach occurs, we will notify affected users and the authorities as the law requires.

## Grievance redressal
${s.grievance_officer ? `Grievance Officer: **${s.grievance_officer}**${s.grievance_email ? `, ${s.grievance_email}` : ""}.` : `To raise a concern about your personal data, ${s.grievance_email ? `email ${s.grievance_email}` : contactLine(s)}.`} ${s.address ? `Postal address: ${s.address}.` : ""} If you are not satisfied with our response, you may approach the Data Protection Board of India.`} />;
}
