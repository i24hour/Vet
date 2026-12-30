import { Legal, contactLine } from "@/components/site/legal";
import { BRAND } from "@/lib/config";
import { meta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const metadata = meta("Terms and Conditions", "Terms governing use of the TOPICALLY learning platform.", "/terms");

export default async function Terms() {
  const s = await getSettings();
  return <Legal title="Terms and Conditions" body={`These terms govern your use of the ${BRAND} website and courses${s.legal_name ? `, operated by ${s.legal_name}` : ""}. By registering or enrolling, you agree to them.

## Your account
Provide accurate information and keep your password confidential. An account is for one person only. We may limit the number of active sessions and suspend accounts used for sharing or misuse.

## Courses and access
- Each course page describes the syllabus, fee and validity period. Access begins once payment is verified and ends when the validity period expires.
- Lessons, tests and live classes may be released progressively during the course.
- We may update content to reflect changes in syllabi or to correct errors.

## Fees and payment
Fees are shown in Indian Rupees. Payments are processed by Razorpay. Refunds are governed by our [Refund and Cancellation Policy](/refund-policy).

## Intellectual property
All lectures, notes, questions and other materials belong to the academy or its licensors and are licensed to you for personal, non-commercial study. You may not record, copy, redistribute, resell or publicly share them, or share private class links.

## Conduct
Be respectful in live classes and communications. Do not attempt to bypass access controls or disrupt the platform.

## Examinations and outcomes
We provide educational support and do not guarantee admission, rank or any examination result. TOPICALLY is an independent academy and is not affiliated with ICAR, UPSC or any university unless expressly stated. Always confirm syllabi and dates from official notifications. Certificates issued here record course completion only.

## Educational purpose
Course content is for academic study and is not a substitute for professional veterinary judgement in treating animals.

## Liability
To the extent permitted by law, our total liability for any claim relating to a course is limited to the fee you paid for that course.

## Changes and governing law
We may update these terms and will post changes here. These terms are governed by the laws of India${s.jurisdiction ? `, and the courts at ${s.jurisdiction} have exclusive jurisdiction` : ""}.

## Contact
For questions about these terms, ${contactLine(s)}.`} />;
}
