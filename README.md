# TrophySim — Public Site

Marketing site for **Trophy Sim Solutions LLC** (operating as TrophySim).
A polished brochure with a working contact form. Nothing more, for now.

## Stack

- Next.js 16 (App Router) · React 19 · TypeScript
- Tailwind CSS v4 · shadcn/ui (base-nova) · Lucide · Framer Motion
- Resend (transactional email) · Zoho Mail (sending domain)
- Vercel (hosting target)

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run start` — serve the production build
- `npm run lint` — eslint

## Environment

Copy `.env.example` to `.env.local` and fill in any keys you have. The site
runs without any env vars set; the contact form gracefully degrades when
`RESEND_API_KEY` is missing.

## Notes

Open assumptions, copy questions, and follow-ups live in [`NOTES.md`](./NOTES.md).
