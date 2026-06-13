# ClipCraze — Creator Monetization Platform

[![Built with Next.js](https://img.shields.io/badge/Built%20with-Next.js%2014-000)](https://nextjs.org)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-336791)](https://www.postgresql.org)
[![Redis/BullMQ](https://img.shields.io/badge/Queue-BullMQ-DC382D)](https://bullmq.io)
[![License MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

**ClipCraze** is a high-performance, decentralized short-form video monetization platform connecting content creators with brands. It features real-time analytics, automated fraud detection, atomic budget management, and performance-based payouts.

## 🚀 Architecture Overview

### Tech Stack
- **Frontend**: Next.js 14, React 18, Tailwind CSS, SWR
- **Backend**: Node.js, TypeScript, Prisma ORM
- **Database**: PostgreSQL + Row-Level Security (Supabase optional)
- **Queue System**: BullMQ (Redis-backed)
- **Authentication**: NextAuth.js with JWT sessions
- **Analytics**: Real-time view tracking, fraud scoring, geographic multipliers
- **Payments**: Stripe/PayPal integration (prepared)

### Key Features
- ✅ **Creator Onboarding**: Multi-platform account linking (TikTok, Instagram, YouTube, X)
- ✅ **Campaign Management**: Brand-created campaigns with budget safeguards
- ✅ **Atomic Transactions**: Row-level locking prevents budget overruns
- ✅ **Background Workers**: Async analytics processing via BullMQ
- ✅ **Anti-Fraud System**: Bot detection, engagement ratio validation, geographic filtering
- ✅ **Performance Formulas**: CPM calculations with geo multipliers and fraud penalties
- ✅ **SEO Optimized**: Full schema.org markup, sitemaps, robots.txt, meta tags
- ✅ **API-First**: RESTful endpoints with Zod validation

---

## 🏗️ Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 13+
- Redis (for BullMQ)
- Git

### 1. Clone & Install
```bash
git clone <repo>
cd clipcraze
npm install
```

### 2. Set Up Environment
```bash
cp .env.example .env.local
```

Edit `.env.local` with:
```
DATABASE_URL="postgresql://user:pass@localhost:5432/clipcraze"
REDIS_URL="redis://localhost:6379"
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
NEXTAUTH_URL="http://localhost:3000"
GOOGLE_CLIENT_ID="xxx"
GOOGLE_CLIENT_SECRET="xxx"
DISCORD_CLIENT_ID="xxx"
DISCORD_CLIENT_SECRET="xxx"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 3. Database Setup
```bash
npx prisma migrate dev
npx prisma db seed  # Optional demo data
```

### 4. Start Development
```bash
npm run dev
# In another terminal:
npm run dev:worker  # Background analytics worker
```

Visit [http://localhost:3000](http://localhost:3000)

---

## 📦 Deployment to Railway

### Step 1 — Push to GitHub
```bash
git add . && git commit -m "Initial ClipCraze build"
git push origin main
```

### Step 2 — Railway Setup
1. Go to [railway.app](https://railway.app)
2. **New Project** → **Deploy from GitHub** → Select your repo
3. Railway auto-detects Next.js

### Step 3 — Add PostgreSQL
1. In your project: **+ New** → **Database** → **PostgreSQL**
2. Auto-injected `DATABASE_URL`

### Step 4 — Add Redis
1. **+ New** → **Database** → **Redis**
2. Auto-injected `REDIS_URL`

### Step 5 — Set Environment Variables
```
NEXTAUTH_SECRET=<random 32 chars>
NEXTAUTH_URL=https://your-app.up.railway.app
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
DISCORD_CLIENT_ID=xxx
DISCORD_CLIENT_SECRET=xxx
NEXT_PUBLIC_APP_URL=https://your-app.up.railway.app
ADMIN_EMAIL=admin@clipcraze.site
ENABLE_ANALYTICS_WORKER=true
```

### Step 6 — Run Migrations
```bash
railway run npx prisma db push
```

### Step 7 — Promote to Admin
In Railway PostgreSQL console:
```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'admin@clipcraze.site';
```

---

## 🗄️ Database Schema

### Core Tables
| Table | Purpose | Key Fields |
|-------|---------|-----------|
| `User` | Creator & Admin accounts | `id`, `role`, `availableBalance`, `lifetimeEarned` |
| `Campaign` | Brand campaigns | `id`, `baseCpm`, `remainingBudget`, `status` |
| `ClipSubmission` | Creator submissions | `id`, `currentViews`, `validatedViews`, `fraudScore` |
| `ViewSnapshot` | Time-series analytics | `id`, `submissionId`, `viewsCaptured`, `capturedAt` |
| `Payout` | Earnings ledger | `id`, `finalAmount`, `geoMultiplier`, `fraudPenalty` |
| `FraudFlag` | Fraud audit trail | `id`, `submissionId`, `severity`, `status` |

### Indexes for Performance
```prisma
// High-frequency lookups
@@index([status])
@@index([userId, paymentStatus])
@@index([submissionId, capturedAt(sort: Desc)])
```

---

## 💰 Payout Calculation Formula

```
Payout = (ΔV_raw / 1000 × CPM_base) × G_geo × (1 - F_fraud)
```

**Where:**
- `ΔV_raw` = View count delta since last check
- `CPM_base` = Campaign base CPM rate
- `G_geo` = Geographic multiplier (0.0–1.0)
  - 1.0 if Tier 1 (US/UK/CA) ≥ 25%
  - 0.5 if Tier 1 ≥ 10%
  - 0.0 if Tier 1 < 10%
- `F_fraud` = Fraud penalty (0.0–1.0)
  - max(bot_score, alt_account_score, deleted_flag)

**Example:**
- 10K views, $2 CPM, 40% Tier 1 viewers, 0.1 fraud score
- Payout = (10,000 / 1,000 × $2) × 1.0 × (1 - 0.1) = **$18**

---

## 🚀 Background Workers

### Analytics Worker
Polls social platform APIs every 5 minutes to collect view counts.

```bash
# Development
npm run dev:worker

# Production (runs automatically)
# Configured in `lib/workers/analytics-worker.ts`
```

**Flow:**
1. Fetch current view count from platform API
2. Calculate view delta
3. Create ViewSnapshot record
4. Update ClipSubmission metrics
5. Enqueue payout if enabled

### Fraud Detection Worker
Analyzes submissions for bot activity and engagement anomalies.

```typescript
// Checks:
- Like/view and comment/view ratios vs. human norms
- Multiple accounts on same platform per campaign
- Video availability (deleted, private, comments disabled)
- Audience geographic distribution
```

---

## 🔐 Security Features

### Row-Level Security (RLS)
Enforces database-level access control:
```sql
CREATE POLICY creator_submission_isolation ON submissions
  FOR ALL TO authenticated
  USING (creator_id = auth.uid());
```

### Atomic Budget Deduction
Uses PostgreSQL `FOR UPDATE` locks to prevent concurrent writes:
```typescript
SELECT * FROM campaigns WHERE id = campaign_id FOR UPDATE;
// Locked during entire transaction
```

### JWT Session Strategy
Stateless authentication with role injection:
```typescript
jwt({ token, user }) {
  token.role = user.role;
  token.workspaceId = user.workspaceId;
  return token;
}
```

---

## 🔍 SEO Optimization

### Implemented
- ✅ **Meta Tags**: Dynamic titles, descriptions, keywords
- ✅ **Open Graph**: Social sharing images and data
- ✅ **Structured Data**: Organization schema, FAQPage schema, Product schema
- ✅ **Sitemap**: Dynamic campaign pages + static routes
- ✅ **Robots.txt**: Crawl directives and rate limiting
- ✅ **Preconnect**: Font and CDN optimization
- ✅ **Canonical URLs**: Duplicate prevention

### Files
- `app/layout.tsx` — Global metadata and schema
- `app/robots.ts` — Crawl rules
- `app/sitemap.ts` — Dynamic sitemap generation
- `lib/seo.ts` — Schema builders and utilities
- `next.config.mjs` — Image optimization

### Testing
```bash
# Check meta tags
curl -I https://clipcraze.site | grep -E "og:|twitter:"

# Validate structured data
https://validator.schema.org/

# Test crawlability
https://search.google.com/test/rich-results
```

---

## 📊 API Reference

### Create Campaign
```http
POST /api/campaigns
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Nike Launch Campaign",
  "description": "Promote new sneaker line",
  "brandName": "Nike",
  "category": "BRAND_PRODUCT",
  "type": "CPM",
  "baseCpm": 2.50,
  "totalBudget": 5000,
  "platforms": ["TIKTOK", "INSTAGRAM"],
  "minTier1Percentage": 25
}
```

### Submit Clip
```http
POST /api/clips
Authorization: Bearer <token>

{
  "campaignId": "cuid123",
  "socialAccountId": "cuid456",
  "videoUrl": "https://tiktok.com/@user/video/123",
  "platform": "TIKTOK"
}
```

### Get Payouts
```http
GET /api/admin/payout-ledger?campaignId=cuid123&page=1
Authorization: Bearer <token>
```

---

## 🐛 Troubleshooting

### Workers Not Running
```bash
# Check Redis connection
redis-cli ping

# Check queue status
npm run redis:monitor

# Restart worker
npm run dev:worker
```

### Database Connection Failed
```bash
# Test connection
psql $DATABASE_URL -c "SELECT 1"

# Reset schema
npx prisma migrate reset
```

### Budget Overrun
```sql
-- Check for race conditions
SELECT * FROM campaigns WHERE remaining_budget < 0;

-- Fix: Revert overpayments
UPDATE campaigns SET remaining_budget = 0 WHERE remaining_budget < 0;
```

---

## 📖 Documentation

- [Database Schema](./prisma/schema.prisma)
- [API Routes](./app/api/)
- [Workers](./lib/workers/)
- [SEO Config](./lib/seo.ts)
- [Auth Setup](./lib/auth.ts)

---

## 📄 License

MIT License — See [LICENSE](LICENSE) file

---

## 🤝 Support

- **Email**: support@clipcraze.site
- **Discord**: [discord.gg/clipcraze](https://discord.gg/clipcraze)
- **Twitter**: [@clipcraze](https://twitter.com/clipcraze)

---

**Built with ❤️ for creators**```

---

## Local Development
```bash
cp .env.example .env.local
# Fill in your values
npm install
npx prisma db push
npm run dev
```

---

## Project Structure
```
clipcraze/
├── app/
│   ├── page.tsx                    ← Marketing homepage
│   ├── login/page.tsx              ← Login page
│   ├── (dashboard)/                ← Clipper app (protected)
│   │   ├── dashboard/page.tsx      ← Home dashboard
│   │   ├── campaigns/page.tsx      ← Browse campaigns
│   │   ├── campaigns/[id]/page.tsx ← Campaign detail + submit clip
│   │   ├── clips/page.tsx          ← My clips tracker
│   │   ├── wallet/page.tsx         ← Earnings + payout request
│   │   ├── teams/page.tsx          ← Referral team
│   │   ├── accounts/page.tsx       ← Connect social accounts
│   │   ├── leaderboard/page.tsx    ← Global leaderboard
│   │   └── settings/page.tsx       ← Account settings
│   ├── (admin)/                    ← Admin panel (admin only)
│   │   └── admin/
│   │       ├── page.tsx            ← Admin overview
│   │       ├── campaigns/new       ← Create campaign
│   │       ├── clips/page.tsx      ← Review clips
│   │       ├── payouts/page.tsx    ← Process payouts
│   │       └── users/page.tsx      ← Manage users
│   └── api/                        ← All API routes
├── components/dashboard/           ← Reusable UI components
├── lib/                            ← db.ts, auth.ts, utils.ts
├── prisma/schema.prisma            ← Full database schema
├── railway.toml                    ← Railway deployment config
└── .env.example                    ← Environment variables template
```

---

## Payout Flow
1. Campaign ends → Admin marks campaign COMPLETE
2. Clippers see final earnings in wallet
3. Clipper requests payout (min $10, PayPal/BTC/ETH/USDT)
4. Admin reviews in `/admin/payouts`
5. Admin clicks "Mark Paid" → balance updates automatically

## Account Verification Flow
1. Clipper submits social handle
2. Must add `craze2026` to bio
3. Admin verifies account + checks: 100+ followers, 50K+ views, Tier 1 audience
4. Admin approves → clipper can join campaigns

## Campaign Creation (Admin Only)
1. Brand contacts you via DM/email
2. Go to `/admin/campaigns/new`
3. Fill in all details (type, CPM rate, budget, platforms, requirements)
4. Set status to ACTIVE → goes live immediately
