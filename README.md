# TOPICALLY Veterinary & Animal Science Academy

*Learn. Practise. Prepare. Excel.*

An online education platform for veterinary and animal science students: course catalogue, enquiries, Razorpay payments, LMS, timed MCQ examinations, live classes and an administration panel.

Built with Next.js, TypeScript, Tailwind CSS and PostgreSQL.

## Run locally

Requires Node.js 22 or later. No database server is needed for development.

```bash
npm install
ADMIN_PASSWORD='choose-a-password-1' npm run admin:create -- admin@example.com "Site Admin"
npm run dev
```

Open http://localhost:3000. Emails generated in development appear at http://localhost:3000/dev-mailbox.

| Command | Purpose |
|---|---|
| `npm test` | Run automated tests |
| `npm run typecheck` | Check TypeScript |
| `npm run build` | Production build and database migrations |
| `npm run migrate` | Apply migrations |
| `npm run import:legacy -- file.json` | Import data from a previous system |
| `npm run backup` | Back up the database |

## Documentation

- [Admin user guide](docs/ADMIN_GUIDE.md)
- [Deployment, domain and costs](docs/DEPLOYMENT.md)
- [Technical documentation](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE.md)
- [Backup and maintenance](docs/MAINTENANCE.md)

## Before launch

Seeded course prices are proposals. Enrolment for a course opens only after an administrator confirms its price and syllabus. Contact details, testimonials and faculty are left empty until the academy supplies them.
