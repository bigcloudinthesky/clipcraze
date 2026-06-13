# ClipCraze Deployment Guide

## Production Deployment Options

### Option 1: Railway (Recommended for Beginners)

**Advantages:**
- Automatic PostgreSQL & Redis provisioning
- Zero-config deployments
- Free tier available
- Environment variable management
- Built-in monitoring

**Steps:**

1. **Push to GitHub**
```bash
git remote add origin https://github.com/YOUR_USERNAME/clipcraze.git
git push -u origin main
```

2. **Create Railway Project**
   - Go to [railway.app](https://railway.app)
   - Click "New Project" → "Deploy from GitHub"
   - Select `clipcraze` repo
   - Railway auto-detects Next.js

3. **Add Services**
   - Click "+ New" → Select "PostgreSQL"
   - Click "+ New" → Select "Redis"
   - Both auto-inject connection strings

4. **Configure Environment**
```
# Critical
DATABASE_URL=<auto-filled>
REDIS_URL=<auto-filled>
NEXTAUTH_SECRET=openssl rand -base64 32
NEXTAUTH_URL=https://<your-railway-domain>.up.railway.app

# OAuth
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
DISCORD_CLIENT_ID=xxx
DISCORD_CLIENT_SECRET=xxx

# App
NEXT_PUBLIC_APP_URL=https://<your-railway-domain>.up.railway.app
ADMIN_EMAIL=admin@clipcraze.site

# Workers
ENABLE_ANALYTICS_WORKER=true
```

5. **Run Migrations**
```bash
railway run npm run db:push
```

6. **Deploy Worker**
   - In Railway: Click "+ New" → "Empty Service"
   - Name: "clipcraze-worker"
   - Set same variables
   - Override start command: `npm run worker`

### Option 2: Vercel (Next.js Optimized)

**Advantages:**
- Fastest Edge performance
- Free Next.js optimizations
- Automatic deployments from Git
- Built-in analytics

**Limitations:**
- Serverless: Limited background job support
- Function timeout: 10 seconds (free) / 60 seconds (pro)
- **Recommendation:** Use Railway for database/Redis, Vercel for frontend only

**Steps:**

1. **Connect GitHub**
   - [vercel.com](https://vercel.com)
   - "New Project" → Import GitHub repo

2. **Set Environment Variables**
   - In project settings → Environment Variables
   - Same as Railway setup above

3. **Configure for Serverless**
   - Update `next.config.mjs`:
```javascript
export const config = {
  maxDuration: 60, // Seconds (Pro plan)
};
```

4. **Deploy Analytics as Separate Service**
   - Use Railway or AWS Lambda for worker
   - Point to shared Vercel database

### Option 3: Docker + Kubernetes (Advanced)

**Advantages:**
- Complete control
- Multi-region deployment
- Cost optimization
- Scaling flexibility

**Dockerfile:**
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Generate Prisma client
COPY prisma ./prisma
RUN npx prisma generate

# Copy source
COPY .next ./.next
COPY public ./public

# Set environment
ENV NODE_ENV=production
ENV PORT=3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s \
  CMD node -e "require('http').get('http://localhost:3000/api/health')"

EXPOSE 3000
CMD ["node", "node_modules/.bin/next", "start"]
```

**docker-compose.yml:**
```yaml
version: '3.9'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://user:pass@db:5432/clipcraze
      REDIS_URL: redis://redis:6379
      # ... other vars
    depends_on:
      - db
      - redis
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  worker:
    build: .
    command: npm run worker
    environment:
      DATABASE_URL: postgresql://user:pass@db:5432/clipcraze
      REDIS_URL: redis://redis:6379
    depends_on:
      - db
      - redis

  db:
    image: postgres:15
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
      POSTGRES_DB: clipcraze
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

volumes:
  postgres_data:
  redis_data:
```

**Deploy to AWS ECS:**
```bash
# Build and push to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account>.dkr.ecr.us-east-1.amazonaws.com
docker build -t clipcraze .
docker tag clipcraze:latest <account>.dkr.ecr.us-east-1.amazonaws.com/clipcraze:latest
docker push <account>.dkr.ecr.us-east-1.amazonaws.com/clipcraze:latest

# Create ECS task definition
aws ecs register-task-definition --cli-input-json file://task-definition.json

# Deploy
aws ecs update-service --cluster clipcraze-cluster --service app-service --force-new-deployment
```

---

## Database Backups

### Automated Backups (Railway)
- Railway automatically backs up PostgreSQL daily
- Retained for 7 days
- Accessible from Railway dashboard

### Manual Backups
```bash
# Export database
pg_dump $DATABASE_URL > backup-$(date +%Y%m%d).sql

# Restore from backup
psql $DATABASE_URL < backup-20240101.sql

# Backup to S3
pg_dump $DATABASE_URL | \
  aws s3 cp - s3://clipcraze-backups/backup-$(date +%Y%m%d).sql.gz
```

---

## Monitoring & Alerting

### Health Checks
```bash
# Should return { status: "healthy" }
curl https://clipcraze.site/api/health

# In production, use:
# - UptimeRobot (free tier)
# - Better Stack
# - Datadog
# - New Relic
```

### Logs

**Railway:**
```bash
railway logs  # View in CLI
```

**Vercel:**
```bash
vercel logs  # View in CLI
```

**Self-hosted:**
```bash
# Docker logs
docker logs clipcraze-app

# Kubernetes logs
kubectl logs deployment/clipcraze-app

# Tail logs with timestamps
tail -f /var/log/clipcraze/*.log | grep ERROR
```

### Key Metrics to Monitor
- **App Health**: CPU, Memory, Response Time
- **Database**: Connection count, Query time, Lock wait
- **Redis**: Memory usage, Connected clients
- **Workers**: Queue depth, Failed jobs, Processing time
- **Errors**: 5xx errors, Unhandled exceptions

---

## Scaling Strategy

### Phase 1: Single Server (0-1K daily users)
- One app instance
- Managed PostgreSQL (Railway/AWS RDS)
- Managed Redis
- ✓ Current setup

### Phase 2: Multi-Region (1K-10K daily users)
- App: 2-3 instances behind load balancer
- Database: Read replicas
- Cache: Redis cluster
- Workers: Dedicated instances (3+)

### Phase 3: Enterprise (10K+ daily users)
- App: Auto-scaling group (5-20 instances)
- Database: Sharding by campaign ID
- Cache: Redis Cluster with Sentinel
- Workers: Kubernetes with auto-scaling
- CDN: CloudFlare for static assets

---

## Pre-Launch Checklist

- [ ] Domain configured (DNS, SSL)
- [ ] Environment variables set (all 15+)
- [ ] Database migrations completed
- [ ] Redis connected and working
- [ ] Health check endpoint responding
- [ ] Worker processing jobs
- [ ] Google Search Console verified
- [ ] GA4 tracking active
- [ ] SMTP configured for emails
- [ ] Admin account created
- [ ] Favicon & OG images added
- [ ] robots.txt accessible
- [ ] sitemap.xml generating
- [ ] API rate limiting enabled
- [ ] CORS configured properly
- [ ] Sentry/error tracking enabled
- [ ] Database backups automated
- [ ] Monitoring alerts set up
- [ ] Documentation deployed
- [ ] Support channels configured

---

## Performance Tuning

### Database Optimization
```sql
-- Index for common queries
CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_submissions_campaign ON clip_submissions(campaign_id);
CREATE INDEX idx_view_snapshots_time ON view_snapshots(submission_id, captured_at DESC);

-- Monitor slow queries
ALTER SYSTEM SET log_min_duration_statement = 1000;  -- 1 second
SELECT pg_reload_conf();
```

### Redis Optimization
```bash
# Monitor command statistics
redis-cli --stat

# Monitor client connections
redis-cli CLIENT LIST

# Clear old data
redis-cli FLUSHDB ASYNC
```

### Next.js Optimization
```javascript
// Enable ISR for campaigns
export const revalidate = 3600; // 1 hour

// Use dynamic imports for large components
const AnalyticsChart = dynamic(
  () => import('@/components/analytics-chart'),
  { loading: () => <Skeleton /> }
);
```

---

## Disaster Recovery

### Database Restore
```bash
# From backup
psql $DATABASE_URL < latest-backup.sql

# Verify integrity
psql $DATABASE_URL -c "SELECT COUNT(*) FROM campaigns;"
```

### Redis Recovery
```bash
# Redis automatically persists to disk
# On restart, it will restore from RDB/AOF files

# Force save
redis-cli BGSAVE
```

### Rollback Deployment
```bash
# Vercel
vercel rollback

# Railway
railway rollback <deployment-id>

# Docker
docker tag <registry>/clipcraze:latest <registry>/clipcraze:v1.0.0
```

---

## Support & Resources

- **Railway Docs:** [railway.app/docs](https://railway.app/docs)
- **Next.js Deployment:** [nextjs.org/docs/deployment](https://nextjs.org/docs/deployment)
- **Prisma Deployment:** [prisma.io/docs/guides/deployment](https://prisma.io/docs/guides/deployment)
- **Docker Best Practices:** [docs.docker.com/develop/dev-best-practices](https://docs.docker.com/develop/dev-best-practices)
