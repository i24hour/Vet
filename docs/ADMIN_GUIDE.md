# Administrator guide

This guide is for the academy owner and staff who run TOPICALLY Veterinary & Animal Science Academy. It describes the Administration screens and the buttons you will see there.

Times on the site are Indian Standard Time (IST). Money is shown in rupees.

## Sign in

Staff use the same login page as students: `/login`.

1. Open `/login`.
2. Enter **Email address** and **Password**.
3. Click **Log in**.

Staff accounts open Administration. Students open their dashboard.

If you forget a password, use **Forgot password?** on the login page. After a reset, sign in again.

To leave, click **Log out** at the bottom of the side menu. **View website** opens the public site. From the student dashboard, staff can also open **Admin panel**.

Change your own password under **Account**. Use **Current password**, **New password** and **Confirm new password**, then click **Change password**. The new password must be at least 8 characters, with a letter and a number. **Open profile** takes you to the full profile page.

## First login (`/setup`)

The first Super Admin is created once, on `/setup`.

The page appears only when both of these are true:

- The site has a setup token of at least 16 characters.
- No Super Admin account exists yet.

If either condition fails, `/setup` is not available.

On **Create the owner account**:

1. Enter the **Setup token**.
2. Enter **Full name**, **Email address**, **Password** and **Confirm password**.
3. Click **Create Super Admin**.

The password must be at least 8 characters, with a letter and a number. After success you are signed in and taken to Administration.

The page then stays closed. Later staff accounts are created under **Staff**.

## Roles and permissions

Each staff account has one role. The side menu shows only the pages that role can open. If someone opens a page they cannot use, they see **You do not have permission to open that page.**

| Role | What they can do |
|---|---|
| Super Admin | Everything, including refunds, settings, staff and logs |
| Admin | Courses, content, students, enquiries, payments (view and re-check), marketing and reports |
| Faculty | Content, tests and live classes for courses assigned to them |
| Student | Own account and enrolled courses. Students do not use Administration |

| Permission | Super Admin | Admin | Faculty |
|---|---|---|---|
| Overview and Account | Yes | Yes | Yes (faculty see **Your courses**) |
| Courses: create, price, publish, archive, merge, assign faculty | Yes | Yes | No |
| Content: modules, lessons, files, tests, live classes | All courses | All courses | Assigned courses only |
| Academy-wide tests (no course) | Yes | Yes | No |
| Students | Yes | Yes | No |
| Enquiries | Yes | Yes | No |
| Payments (view, export, re-check) | Yes | Yes | No |
| Refunds (approve or reject) | Yes | No | No |
| Announcements, FAQs, banners, coupons, testimonials, articles | Yes | Yes | No |
| Reports and CSV exports | Yes | Yes | Results export only, for assigned courses |
| Settings | Yes | No | No |
| Staff | Yes | No | No |
| Logs and scheduled jobs | Yes | No | No |

Faculty who have no assigned course see **No courses assigned** and **Ask an administrator to assign you to a course.**

## Getting started checklist

Use this after the owner account exists.

1. Open **Settings**. Fill **Contact email** and **Contact phone**. Add legal name, grievance officer, refund window and notification emails. Click **Save settings**.
2. On **Settings**, check **Integrations**. Payments, email and scheduled jobs should read **Configured**; the others are optional. Secrets are never shown on this page. Ask the person who hosts the site if an item reads **Not configured**.
3. Open **Courses**. Starter courses may already be published with a proposed fee. Enrolment stays closed until the price and syllabus are confirmed.
4. For each course you will sell: review the fee and validity, check the syllabus against the current official notification, then confirm both (see Courses below).
5. Open **Manage content**. Review starter modules, chapters and lessons. Upload lectures and study files.
6. Open **Tests**. Add or import questions, then **Publish**.
7. Under **Staff**, create Admin and Faculty accounts. Assign faculty on each course.
8. Add public FAQs, and verify any testimonials you want on the homepage.
9. Complete one small live payment, then refund it if you are Super Admin.
10. On **Overview**, work through **Setup checklist** until each line has a green tick.

Daily: review new enquiries, failed payments and refund requests. Weekly: Super Admin should open **Logs**.

## Overview

Admins and Super Admins see **Overview** with live figures:

- **Students**
- **Active enrolments**
- **Revenue this month** (and total)
- **New enquiries**
- **Successful payments** (with pending and failed counts)
- **Published courses**
- **Upcoming live classes**
- **Tests taken**

**Setup checklist** flags:

- Course prices still unconfirmed
- Syllabi not verified
- Missing contact email or phone
- Integrations not configured
- Refunds waiting

**Recent payments** and **Recent enquiries** list the latest records. **View all** opens the full list.

Faculty see **Your courses** instead: course, status, enrolments, modules, and **Manage content**.

## Courses

Open **Courses**. Search by title, slug or subject. Filter by **Draft**, **Published** or **Archived**. Click **Apply** or **Reset**.

The list shows status, price, whether enrolment is **Open** or **Closed**, and student count. An unconfirmed price is marked **Unconfirmed**. Click the course title to edit it, or **Content** to open the outline.

Faculty can open assigned courses. They see a **Course summary**. They cannot change price, publish, merge or assign faculty.

### Create a course

Admins and Super Admins click **New course**.

The page says: save as a draft first. Publish when the outline is ready, then confirm the price and syllabus to open enrolment.

Fill the form, then click **Create course**. A new course starts as a draft.

Main fields:

- **Basics**: title, slug (leave blank to generate from the title; if you type one, use letters, numbers or hyphens), category, subject, examination, language, sort order, audience, short and full description. Tick **Featured on the homepage** and **Issue a certificate on completion** if needed.
- **Price and access**: **Price (₹)** (enter 0 for a free course) and **Validity (days)** (leave blank for lifetime access). Tick **Price confirmed** and **Syllabus verified** only after you have checked them.
- **Thumbnail**: JPG, PNG or WebP, plus alt text.
- **Syllabus and lists**: one item per line. In **Syllabus**, start a group with `## Heading`.
- **Search listing**: meta title and description.

Click **Save course** after later edits.

### Publish, unpublish, archive, delete

On a course page:

- **Publish** makes the course visible in the public catalogue.
- **Unpublish** returns it to draft and removes the homepage feature. Students no longer see it in the catalogue.
- **Archive** hides it and removes the homepage feature.
- **Delete** is available only when the course has no enrolments or orders. Otherwise the page says the course can only be archived.

Publishing a course does not open enrolment by itself.

### Confirm a proposed price and verify the syllabus

A published course can still show a **Proposed fee** on the public page. Students then see **Enrolment opens soon** and are asked to send an enquiry. Checkout says enrolment has not opened yet.

Enrolment opens only when all three are true:

1. The course is published.
2. **Price confirmed** is ticked.
3. **Syllabus verified** is ticked.

Two ways to confirm:

1. On the course form, tick **Price confirmed** and **Syllabus verified**, then click **Save course**.
2. If the course is already published and either box is still open, click **Confirm price & open enrolment**. Confirm the prompt **Confirm the price and syllabus, and open enrolment?** This ticks both boxes.

Review the fee, validity and syllabus before you confirm. For examination courses, check the syllabus against the latest official notification. Until the syllabus is verified, a syllabus note on the public page can still appear as a warning.

The course header shows **Enrolment is open** or **Enrolment is closed**.

### Assign faculty

On the course page, **Assigned faculty** lists active faculty accounts. Tick the people who should manage that course, then click **Save faculty**.

Faculty can then manage content, tests and live classes for that course. If the list is empty, create faculty under **Staff** first.

### Merge a duplicate course

Use this when two catalogue entries are the same course.

1. Open the duplicate (the course that should disappear).
2. Under **Merge a duplicate**, choose the **Surviving course**.
3. Click **Merge into selected course**.
4. Confirm: enrolments, orders and content move to the surviving course. This cannot be undone.

What the merge does:

- Moves enrolments, orders, modules, resources, tests, live classes, enquiries, announcements, FAQs and coupons to the surviving course.
- Combines syllabus, objectives, outcomes and features. Keeps the longer description and information text.
- If a student is enrolled in both, they keep the longer access.
- Copies faculty assignments to the surviving course.
- Archives the duplicate. It is not deleted. The old public URL redirects to the surviving course.

You cannot merge a course into itself, or merge a course that was already merged. A merged course shows **This course was merged into another course and is archived.**

## Content, uploads and video

Open a course and click **Manage content**. The outline is modules, then chapters, then lessons.

### Build the outline

1. Under **Add module**, enter a title and optional description, then click **Add module**.
2. Use **Up** and **Down** to reorder. Click **Edit** and then **Rename module** to save a new title. **Delete** removes the module and all of its chapters and lessons.
3. Under each module, enter **New chapter** and click **Add chapter**. Rename, reorder or delete chapters the same way.
4. Under a chapter, enter **New lesson title** and click **Add lesson**. New lessons from this form are published immediately, with no video yet.
5. Click **Edit** or the lesson title to edit it. **Preview** opens the student lesson view.

On the lesson page:

- **Title**, **Summary**, **Body (Markdown)**, **Practice questions**, **Duration (minutes)**
- **Free preview**: visitors can open this lesson on a published course
- **Published**: unpublished lessons stay hidden from students
- Click **Save lesson**
- **Preview lesson** opens the student view
- **Delete lesson** removes it

Markdown supports headings, lists, bold, italic and links. **Body preview** shows the formatted text.

### Video

Under **Video**, choose **Video source**:

- **No video**
- **Bunny Stream**: paste the **Bunny video id**
- **Uploaded file**: upload **Video file (MP4 or WebM)**. You may also add **Low-quality video (optional)** for slow connections.

Bunny Stream must be configured on the server. If uploads fail, check file type and size (see Troubleshooting).

### Files and reading links

**Course resources** sit on the content page. **Lesson resources** sit on the lesson page. Enrolled students can open them.

To add a resource:

1. Enter **Title**.
2. Choose **Kind**: **PDF**, **Presentation**, **Image** or **Reading link**.
3. Upload the file, or for a reading link enter a **Reading URL** that starts with `https://`.
4. Leave **Allow download** ticked if students may download the file. Untick it for view only.
5. Click **Add resource**.

**Delete** removes a resource.

Allowed uploads include PDF, JPG, PNG, WebP, MP4, WebM and PowerPoint. Images used as course thumbnails or article covers are stored as public images. Lesson files and videos stay private and are shown only to people who may open that course.

## Tests and bulk question import

Open **Tests**. Search by title. Filter **Published** or **Draft**. Click **New test**.

### Create a test

Fill **Test details**:

- **Title** and **Description**
- **Course**: faculty must choose an assigned course. Admins may leave **Academy-wide (no course)**. An academy-wide test is open to every registered student. A course test is for students enrolled in that course.
- **Linked lesson**: optional
- **Kind**: **Topic-wise**, **Subject-wise**, **Full-length Mock**, **Previous-year Practice** or **Lesson Quiz**
- **Subject**
- **Duration (minutes)**
- **Max attempts**: 0 means unlimited

Under **Marking**, click a preset (`+4 / −1`, `+1 / −0.25`, `+2 / −0.5`, `+1 / 0`) or enter **Marks for a correct answer** and **Negative marks**.

You can also set:

- **Shuffle questions**
- **Shuffle options**
- **Review mode**: **Immediately after submit**, **After the test closes**, or **Never**
- **Available from** and **Available until** (IST)

Click **Create test** or **Save test**. A new test starts as a draft.

### Questions

Each question needs at least four options, and at most eight. Use **Add option** or **Remove last option**. Choose **Correct answer**. Optional fields: **Explanation**, **Subject**, **Marks override**, **Negative marks override**, and **Lock option order**.

Click **Add question** or **Save question**. Use **Up**, **Down** and **Delete** to manage the list.

### Bulk import

On the test page, **Bulk import** accepts CSV or a simple text format. Paste into **Paste questions**, then click **Import questions**. Import at most 200 questions at a time. Each question needs at least four options. The correct answer may be A–H or a number starting at 1.

**CSV.** First row is the header:

```
prompt,option_a,option_b,option_c,option_d,correct,explanation,subject,marks,negative_marks,lock_options
```

Example:

```
prompt,option_a,option_b,option_c,option_d,correct,explanation,subject,marks,negative_marks,lock_options
Which organ produces bile?,Liver,Kidney,Spleen,Pancreas,A,The liver produces bile.,Anatomy,1,0,no
```

You may add `option_e` through `option_h`. Wrap a field in quotes if it contains a comma. For `lock_options`, use `yes`, `true`, `1` or `y` to lock.

**Text blocks.** Separate questions with a blank line:

```
Q: Which organ produces bile?
A) Liver
B) Kidney
C) Spleen
D) Pancreas
Answer: A
Explanation: The liver produces bile.
Subject: Anatomy
Marks: 1
Negative: 0
Lock: no
```

`Answer:` may also be written as `Correct:` or `Ans:`. Options may use `A)`, `A.` or `A:`.

If a row is wrong, the import stops and reports the question number. Fix the paste and try again. Successful imports add questions after any that are already on the test.

### Publish and results

- **Publish** requires at least one question. Students then see the test when it is open.
- **Unpublish** hides it from students.
- **Duplicate** copies the test and its questions as a draft named with `(copy)`.
- **Delete** works only when nobody has attempted the test. If there are attempts, unpublish instead.
- **Results** lists submitted attempts: student, score, correct, incorrect, unattempted, submitted time. **auto** means time ran out. **Export CSV** downloads that test’s results.

Editing questions later does not change papers that students have already started. Those attempts keep the questions they were given.

A published test that is not a lesson quiz can send a “test available” notice when it opens. Lesson quizzes do not send that notice.

## Live classes

Open **Live classes**. Times are IST. Meeting links stay on this page and on the student dashboard. They are never emailed.

1. Click **Schedule class**.
2. Choose **Course**, enter **Title** and **Description**.
3. Set **Starts at** and **Duration (minutes)** (at least 15).
4. Enter **Meeting link** starting with `https://`. You can add the link later. The list then shows **no link yet** or **link added**.
5. Leave **Notify enrolled students** ticked if you want an email and in-app notice without the meeting URL.
6. Click **Schedule class**.

**Edit** is available while the class is scheduled. Saving an edit notifies enrolled students, again without the meeting link. If you change the start time, the reminder can be sent again.

**Cancel** asks **Cancel this class and notify enrolled students?** A cancelled class cannot be edited. Schedule a new class instead.

Students join from their dashboard from 15 minutes before the start until 30 minutes after the class duration ends. Staff assigned to the course can open the link outside that window. If the link is missing, students see that it has not been added yet.

A reminder is sent about 60 minutes before a scheduled class, when scheduled jobs run.

## Students

Open **Students**. Search by name, email or mobile. **Export CSV** downloads the current search.

Click a name to open the profile: mobile, college, qualification, interest, status, email verification, join date, enrolments, payments and test performance.

Actions:

- **Suspend** signs the student out of every device.
- **Reactivate** restores the account.
- **Mark email verified** appears when the email is not yet verified.
- **Send password reset** queues a reset email. The account must be active.

**Grant enrolment** creates or reactivates a manual enrolment and notifies the student. Choose **Course**. **Validity (days)** is optional; leave it blank to use the course validity. Add a **Note** if needed. Click **Grant enrolment**.

On each enrolment:

- **Extend** adds days. Lifetime access stays lifetime.
- **Revoke** ends access to that course.
- **Restore** turns access back on.

Staff accounts opened from this directory are not edited here. Use **Staff**.

## Enquiries

Open **Enquiries**. The menu shows a count of new enquiries. Search by name or mobile. Filter by status, type, course and date. Click **Apply**. **Export CSV** uses the same filters.

Statuses: New, Contacted, Follow-up Required, Converted, Closed.

Types: Course, Admission, Contact, Technical, Payment, Other.

Open a reference number. Use **Call**, **WhatsApp** or **Email** to reach the person.

- **Update status**: choose a status and click **Save status**.
- **Internal note**: staff-only. Click **Add note**.
- **Email reply**: the reply is emailed to the enquirer and stored on the record. Click **Send reply**. If the enquiry was still New, a reply sets it to Contacted.
- **History** lists notes and email replies.

New enquiries also notify the staff emails in Settings.

## Payments and refunds

Open **Payments**. Search by student, email, receipt or transaction. Filter by payment status, refund status and course. **Export CSV** uses the same filters.

Payment statuses: pending, successful, failed, cancelled, refunded.

Refund statuses: none, requested, processing, processed, rejected.

Click a student name to open the payment. You can see amount, discount, coupon, validity, gateway order, transaction, method, and the event log.

- **Re-check with gateway** asks the payment provider for the true status. Use this when a student paid but is not enrolled yet.
- **Download receipt** is available after a receipt number exists.
- **Student profile** opens the student.

Admins can view payments and re-check them. Only Super Admin sees the **Refund** panel.

### Refunds

A student can request a refund online only when the payment is a successful Razorpay payment, the amount is above zero, no refund is already open, and the payment is still inside **Refund window (days)** in Settings. A window of 0 turns off online requests.

When a request arrives, Super Admin opens the payment:

- **Reject refund**: enter a **Reason** (at least 5 characters) and confirm. The student is notified.
- **Approve refund**: optional reason. Confirm **Refund this payment through the gateway? Course access will end when the refund is processed.**

Super Admin can also approve a refund when there is no open request, if the payment is still successful.

After the gateway processes the refund, the order is marked refunded and course access from that payment ends. If a second payment is captured for an order that is already paid, staff are notified to review and refund it in Razorpay.

Free enrolments (amount zero) do not go through the payment gateway.

## Coupons, announcements, banners, FAQs, testimonials and articles

These pages need marketing permission (Admin and Super Admin).

### Coupons

Open **Coupons**. Click **New coupon**.

- **Code** is stored in capitals.
- **Kind**: **Percent** (1–100) or **Flat amount (₹)**.
- **Value**: percent, or rupees for a flat discount.
- **Course**: one course, or **Any course**.
- **Max uses**: leave blank for unlimited.
- **Starts** and **Expires**: optional, IST.
- **Active**: untick to stop new uses.

The list shows uses. Students enter the code at checkout. A coupon is refused if it is inactive, for another course, outside its dates, or fully used. The payment gateway cannot charge less than ₹1, so a discount that would leave less than ₹1 is reduced so the student still pays ₹1.

**Edit** and **Delete** are on each row.

### Announcements

Open **Announcements**. Click **New announcement**.

- **Course**: one course, or **All students**
- **Title** and **Message**
- **Important**
- **Published**
- **Notify students**: sends an in-app notice and email, only if the announcement is published

Click **Save announcement**. **Edit** and **Delete** are on each row.

### Banners

Open **Banners**. Click **New banner**.

- **Message**
- **Link**: a site path such as `/courses`, or an `https://` URL
- **Link label**
- **Starts** and **Ends**
- **Active**

The public site shows one banner: the newest active banner whose start and end times include now. If **Link label** is empty, the site shows **Learn more**.

### FAQs

Open **FAQs**. Click **New FAQ**.

- **Course**: one course, or **Academy-wide**
- **Question** and **Answer**
- **Position**: lower numbers appear first
- **Published**

Academy-wide FAQs appear on the homepage (up to six) and the contact page. Course pages also show that course’s FAQs.

### Testimonials

Open **Testimonials**. Only verified testimonials appear on the public site.

Click **New testimonial**. Enter **Name**, **Context** (for example, BVSc student) and **Quote**. Tick **Verified** only after you have checked the quote. Saving as verified records you as the verifier.

### Articles

Open **Articles**. Click **New article**.

- **Title**, **Slug** (leave blank to generate; if you type one, use letters, numbers or hyphens), **Category**, **Author**
- **Excerpt**
- **Body (Markdown)**
- **Cover image** and **Cover alt text**
- **Meta description**
- **Published**

Click **Save article**. Unpublished articles stay off the public site. **Delete** is on the list.

## Reports and exports

Open **Reports**. Figures come from live orders, enrolments, enquiries and submitted tests.

The page shows:

- **Revenue by month**
- **Revenue by course**
- **Enrolments by course** (active and all)
- **Enquiry funnel**
- **Test performance** (attempts and average)

Export buttons:

- **Export students**
- **Export enrolments**
- **Export payments**
- **Export enquiries**
- **Export results**

The same CSV files are also available as **Export CSV** on Students, Payments, Enquiries, and a test’s Results page. Students, payments and enquiries exports follow the filters on those pages.

Faculty can export results for tests on assigned courses. They do not see the Reports page.

## Settings

Only Super Admin can open **Settings**. Click **Save settings** after edits.

- **Homepage**: hero title, hero subtitle, introduction, about
- **Contact**: email, phone, WhatsApp number, support hours, address
- **Legal**: legal name, GSTIN, grievance officer, grievance email, jurisdiction
- **Staff notifications**: notify emails (comma-separated; falls back to the contact email) and notify WhatsApp
- **Social links**: Instagram, YouTube, Facebook, Telegram, LinkedIn, X
- **Policies**: refund window in days, additional refund policy text, **Require a verified email before enrolment**, **Certificates enabled**

Email verification is required at enrolment only when email sending is configured and **Require a verified email before enrolment** is on. Certificates are issued only when **Certificates enabled** is on and the course has **Issue a certificate on completion** ticked.

**Integrations** shows whether Razorpay, the Razorpay webhook, email, WhatsApp, file storage, Bunny Stream and scheduled jobs are configured. You cannot enter secrets on this page.

## Staff

Only Super Admin can open **Staff**.

Click **Add staff**. Enter **Full name**, **Email**, optional **Mobile**, and **Role** (Faculty, Admin or Super Admin). Click **Create account**. The new person receives a password reset email so they can set a password.

On each row:

- Change **Role** (Super Admin, Admin, Faculty or Student) and click **Update role**. Choosing Student removes that person’s faculty course assignments.
- **Suspend** signs the person out. You cannot suspend your own account.
- **Reactivate** restores a suspended account.

You cannot demote your own account. The last active Super Admin cannot be demoted or suspended. An email that is already registered cannot be used for a new staff account.

## Logs and scheduled jobs

Only Super Admin can open **Logs**.

Tabs:

- **Audit**: staff actions, with time, actor, action and record
- **Errors**: application errors
- **Outbox**: queued email and WhatsApp messages. Sensitive messages hide the recipient and subject. Failed messages that are not sensitive have **Retry**.

**Run scheduled jobs now** asks for confirmation, then runs the same work as the automatic schedule. The result reports reminders, tests, reconciled payments and emails sent.

Those jobs:

- Send live-class reminders
- Announce tests that have opened
- Submit exam attempts whose time has run out
- Re-check recent open payments with Razorpay
- Cancel pending orders older than one day
- Send queued email and WhatsApp
- Clear old sessions and temporary records

Ask the person who hosts the site to run these jobs every 10–15 minutes. Use **Run scheduled jobs now** if reminders or emails are waiting.

## Troubleshooting

**`/setup` does not open.** Setup works only before the first Super Admin exists, and only when the setup token is configured. Sign in at `/login` instead. If you cannot sign in, ask the person who hosts the site.

**You do not have permission.** Your role does not include that page. Faculty also need to be assigned to the course.

**Students cannot enrol.** The course must be published, with **Price confirmed** and **Syllabus verified**. Checkout also needs Razorpay configured, unless the course is free. If **Require a verified email before enrolment** is on, the student must verify email first.

**Paid but not enrolled.** Open the payment and click **Re-check with gateway**. If it stays pending, ask the host to confirm the Razorpay webhook and scheduled jobs.

**Refund buttons are missing.** Only Super Admin can approve or reject refunds. The payment must still be successful.

**A test will not publish.** Add at least one question first.

**A test or course will not delete.** Tests with attempts must be unpublished. Courses with enrolments or orders must be archived.

**Faculty cannot see a course.** Assign them under **Assigned faculty**. The faculty account must be active.

**Live class has no join link.** Edit the class and add a meeting link starting with `https://`. Students join from the dashboard, not from email.

**Emails not arriving.** Super Admin: open **Logs → Outbox**. Retry failed messages. Confirm email is **Configured** under Settings. New staff must use the password reset email to set a password.

**Uploads fail.** Use an allowed type. Images up to 8 MB, PDF and PowerPoint up to 100 MB. Without cloud storage, files are limited (50 MB unless the host raised that limit). Video files can be large; Bunny Stream is the usual choice for lectures.

**Video unavailable.** For Bunny Stream, paste the video id and confirm Bunny is **Configured**. For uploaded files, use MP4 or WebM.

**Forgot the owner password.** Use **Forgot password?** on `/login`. If that email cannot be delivered, the person who hosts the site can reset the owner account.
