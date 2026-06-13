# ClipCraze - Quick Start Guide

## 🚀 Get Running in 5 Minutes

### Prerequisites
- Node.js 18+ ([download](https://nodejs.org/))
- PostgreSQL 13+ ([download](https://www.postgresql.org/download/))
- Redis ([download](https://redis.io/download) or use [Docker](https://www.docker.com/))
- Git

### Step 1: Clone & Install (1 minute)
```bash
cd clipcraze
npm install
```

### Step 2: Configure Environment (1 minute)
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
# Database (required)
DATABASE_URL="postgresql://user:password@localhost:5432/clipcraze"

# Redis (required)
REDIS_URL="redis://localhost:6379"

# Auth (required)
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
NEXTAUTH_URL="http://localhost:3000"

# OAuth (optional for testing)
GOOGLE_CLIENT_ID="test"
GOOGLE_CLIENT_SECRET="test"
DISCORD_CLIENT_ID="test"
DISCORD_CLIENT_SECRET="test"

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Step 3: Setup Database (2 minutes)
```bash
# Run migrations
npm run db:push

# Optional: Seed demo data
npm run db:seed
```

### Step 4: Start Services (1 minute)
```bash
# Terminal 1: Start dev server
npm run dev

# Terminal 2: Start background workers
npm run dev:worker
```

### Step 5: Access Application
```bash
# Open in browser
open http://localhost:3000

# Test API
curl http://localhost:3000/api/health
```

---

## 🎯 Common Tasks

### Create Test Campaign
```bash
# Via API
curl -X POST http://localhost:3000/api/campaigns \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <jwt_token>" \
  -d '{
    "title": "Test Campaign",
    "description": "Test campaign for testing",
    "brandName": "TestBrand",
    "category": "GAMING",
    "type": "CPM",
    "baseCpm": 2.5,
    "totalBudget": 1000,
    "platforms": ["TIKTOK", "INSTAGRAM"]
  }'
```

### Submit Test Clip
```bash
# Via API
curl -X POST http://localhost:3000/api/clips \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <jwt_token>" \
  -d '{
    "campaignId": "<campaign_id>",
    "socialAccountId": "<account_id>",
    "videoUrl": "https://tiktok.com/@user/video/123",
    "platform": "TIKTOK"
  }'
```

### View Queue Status
```bash
# Check Redis queue
redis-cli LLEN bullmq:::platform-analytics
redis-cli LLEN bullmq:::fraud-detection

# Monitor in real-time
redis-cli --stat
```

### Check Database
```bash
# Open Prisma Studio
npm run db:studio

# This opens http://localhost:5555
# Visual database editor
```

---

## 🔧 Development Workflow

### Make API Changes
```bash
# 1. Edit app/api/[route]/route.ts
# 2. Server hot-reloads automatically
# 3. Test endpoint

curl http://localhost:3000/api/health
```

### Update Database Schema
```bash
# 1. Edit prisma/schema.prisma
# 2. Create migration
npm run db:push
# or
npx prisma migrate dev --name your_migration_name
```

### Add New Worker
```bash
# 1. Create lib/workers/your-worker.ts
# 2. Add queue in lib/queues.ts
# 3. Start with: npm run dev:worker
```

### Test Fraud Detection
```bash
# Manually enqueue fraud check
redis-cli LPUSH bullmq:::fraud-detection '{"submissionId":"test"}'

# Watch worker output in terminal
```

---

## 🐛 Troubleshooting

### PostgreSQL Connection Failed
```bash
# Check if server is running
pg_isready -h localhost -p 5432

# Start PostgreSQL
# macOS: brew services start postgresql
# Linux: sudo systemctl start postgresql
# Windows: use pgAdmin or PostgreSQL installer
```

### Redis Connection Failed
```bash
# Check if Redis is running
redis-cli ping  # Should return PONG

# Start Redis
# macOS: brew services start redis
# Linux: sudo systemctl start redis-server
# Docker: docker run -d -p 6379:6379 redis:7
```

### Database Migration Failed
```bash
# Reset (careful - deletes data!)
npm run db:push -- --force-reset

# Or manually
psql $DATABASE_URL -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
npm run db:push
```

### Workers Not Processing
```bash
# Check Redis connection
redis-cli PING  # Should return PONG

# Check worker terminal for errors
# Restart workers with: npm run dev:worker

# Check queue depth
redis-cli LLEN bullmq:::platform-analytics
```

---

## 📊 Monitoring

### API Health
```bash
curl http://localhost:3000/api/health

# Expected response:
{
  "status": "healthy",
  "timestamp": "2026-06-12T...",
  "checks": {
    "database": "✓",
    "redis": "✓"
  }
}
```

### Database Performance
```bash
npm run db:studio
# Opens Prisma Studio at http://localhost:5555
```

### Worker Activity
```bash
# Watch queue lengths
watch -n 1 'redis-cli LLEN bullmq:::platform-analytics'

# Or use Redis CLI
redis-cli
> INFO
> LLEN bullmq:::platform-analytics
> LLEN bullmq:::fraud-detection
```

---

## 🧪 Testing

### Unit Tests
```bash
# TODO: Add jest/vitest
npm run test
```

### API Testing
```bash
# Using curl
curl -X GET http://localhost:3000/api/campaigns

# Using Postman
# Import API from http://localhost:3000/api/swagger.json

# Using Thunder Client (VSCode)
# See .vscode/thunder-client.json
```

### Load Testing
```bash
# 100 requests in 10 seconds
ab -n 100 -c 10 http://localhost:3000/api/health

# Or using autocannon
npm install -g autocannon
autocannon http://localhost:3000/api/health
```

---

## 📈 Performance Tips

### Database
```typescript
// ✅ Good: Only select needed fields
const campaigns = await prisma.campaign.findMany({
  select: { id: true, title: true, baseCpm: true }
});

// ❌ Bad: Fetches all fields
const campaigns = await prisma.campaign.findMany();
```

### Queries
```typescript
// ✅ Good: Use indexes
WHERE status = 'ACTIVE' AND userId = '123'  // Indexed

// ❌ Bad: Query non-indexed fields
WHERE description LIKE '%keyword%'  // Full table scan
```

### Workers
```bash
# Adjust concurrency based on CPU cores
# Edit lib/queues.ts:
// concurrency: 10  # For 8-core CPU
// concurrency: 5   # For 4-core CPU
```

---

## 🚀 Next Steps

### 1. Explore the Codebase
- Start with [README.md](./README.md)
- Review [prisma/schema.prisma](./prisma/schema.prisma)
- Check [lib/queues.ts](./lib/queues.ts)
- Read [lib/payout-calculator.ts](./lib/payout-calculator.ts)

### 2. Understand the Architecture
- See [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)
- Review data flow diagrams
- Understand fraud detection algorithm
- Learn payout calculation formula

### 3. Deploy to Production
- Follow [DEPLOYMENT.md](./DEPLOYMENT.md)
- Choose: Railway, Vercel, or Docker
- Set environment variables
- Run migrations

### 4. Integrate Social Media APIs
- Get TikTok API credentials
- Get Instagram Graph API token
- Get YouTube API key
- Update [lib/view-scraper.ts](./lib/view-scraper.ts)

### 5. Add Payment Processing
- Set up Stripe account
- Set up PayPal account
- Implement payment routes
- Update creator payout flow

---

## 📞 Quick Links

| Resource | Link | Purpose |
|----------|------|---------|
| Documentation | [README.md](./README.md) | Main guide |
| Database Schema | [schema.prisma](./prisma/schema.prisma) | Data structure |
| API Routes | [app/api/](./app/api/) | Backend endpoints |
| Workers | [lib/workers/](./lib/workers/) | Background jobs |
| Environment | [.env.example](./.env.example) | Config template |
| Deployment | [DEPLOYMENT.md](./DEPLOYMENT.md) | Deploy guide |
| SEO | [SEO_CHECKLIST.md](./SEO_CHECKLIST.md) | SEO optimization |

---

## 🎓 Learning Resources

### Architecture
- [Next.js App Router](https://nextjs.org/docs/app)
- [Prisma ORM](https://www.prisma.io/docs/)
- [PostgreSQL](https://www.postgresql.org/docs/)
- [BullMQ](https://docs.bullmq.io/)

### Deployment
- [Railway Platform](https://docs.railway.app/)
- [Vercel Platform](https://vercel.com/docs)
- [Docker & Kubernetes](https://docs.docker.com/)

### Best Practices
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [Next.js Performance](https://nextjs.org/docs/advanced-features/measuring-performance)
- [Database Optimization](https://wiki.postgresql.org/wiki/Performance_Optimization)

---

## ✅ Verification Checklist

After setup, verify:
- [ ] `npm run dev` starts without errors
- [ ] `npm run dev:worker` processes jobs
- [ ] `curl http://localhost:3000/api/health` returns healthy
- [ ] Database has tables: `User`, `Campaign`, `ClipSubmission`
- [ ] Redis is connected: `redis-cli ping` returns PONG
- [ ] Campaigns can be created via API
- [ ] Clips can be submitted via API
- [ ] Workers are processing jobs

---

## 🎉 You're All Set!

You now have a running instance of ClipCraze with:
- ✅ Full backend API
- ✅ Real-time analytics processing
- ✅ Fraud detection system
- ✅ Atomic budget management
- ✅ SEO optimization
- ✅ Production-ready architecture

**Ready to:**
1. Create campaigns
2. Submit clips
3. Track performance
4. Process payouts
5. Deploy to production

**Questions?** Check [README.md](./README.md) or [DEPLOYMENT.md](./DEPLOYMENT.md)

**Ready to deploy?** Follow [DEPLOYMENT.md](./DEPLOYMENT.md) for Railway, Vercel, or Docker
