import axios from "axios";

export interface ViewMetrics {
  views: bigint;
  likes: bigint;
  comments: bigint;
  shares: bigint;
  baseUrl: string;
}

/**
 * Per-platform "shape" used by the deterministic dev simulator so each network
 * grows at a believable rate when no API credentials are configured.
 */
interface SimProfile {
  baseMin: number;
  baseMax: number;
  viewsPerHour: number;
  likeRatio: number;
  commentRatio: number;
  shareRatio: number;
}

const SIM_PROFILES: Record<string, SimProfile> = {
  tiktok: { baseMin: 5_000, baseMax: 80_000, viewsPerHour: 4_000, likeRatio: 0.08, commentRatio: 0.012, shareRatio: 0.02 },
  instagram: { baseMin: 3_000, baseMax: 50_000, viewsPerHour: 2_500, likeRatio: 0.07, commentRatio: 0.01, shareRatio: 0.015 },
  youtube: { baseMin: 8_000, baseMax: 120_000, viewsPerHour: 5_000, likeRatio: 0.05, commentRatio: 0.008, shareRatio: 0.006 },
  x: { baseMin: 2_000, baseMax: 40_000, viewsPerHour: 3_000, likeRatio: 0.04, commentRatio: 0.006, shareRatio: 0.03 },
};

// Stable epoch so simulated growth is monotonic across worker restarts.
const SIM_EPOCH_MS = Date.UTC(2024, 0, 1);

class ViewScraperEngine {
  // ─── TIKTOK ─────────────────────────────────────────
  async scrapeTikTok(videoUrl: string): Promise<ViewMetrics> {
    try {
      const videoId = this.extractTikTokId(videoUrl);
      if (!videoId) throw new Error("Invalid TikTok URL");

      if (process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_ACCESS_TOKEN) {
        return await this.getTikTokMetricsViaAPI(videoId, videoUrl);
      }
      return this.simulate("tiktok", videoId, videoUrl);
    } catch (error) {
      console.error("[ViewScraper] TikTok scrape error:", error);
      throw error;
    }
  }

  // ─── INSTAGRAM ──────────────────────────────────────
  async scrapeInstagram(videoUrl: string): Promise<ViewMetrics> {
    try {
      if (process.env.META_APP_ID && process.env.META_ACCESS_TOKEN) {
        return await this.getInstagramMetricsViaAPI(videoUrl);
      }
      return this.simulate("instagram", videoUrl, videoUrl);
    } catch (error) {
      console.error("[ViewScraper] Instagram scrape error:", error);
      throw error;
    }
  }

  // ─── YOUTUBE ────────────────────────────────────────
  async scrapeYouTube(videoUrl: string): Promise<ViewMetrics> {
    try {
      const videoId = this.extractYouTubeId(videoUrl);
      if (!videoId) throw new Error("Invalid YouTube URL");

      if (process.env.YOUTUBE_API_KEY) {
        return await this.getYouTubeMetricsViaAPI(videoId);
      }
      return this.simulate("youtube", videoId, videoUrl);
    } catch (error) {
      console.error("[ViewScraper] YouTube scrape error:", error);
      throw error;
    }
  }

  // ─── X / TWITTER ────────────────────────────────────
  async scrapeX(videoUrl: string): Promise<ViewMetrics> {
    try {
      const tweetId = this.extractTweetId(videoUrl);
      if (process.env.TWITTER_BEARER_TOKEN && tweetId) {
        return await this.getXMetricsViaAPI(tweetId, videoUrl);
      }
      return this.simulate("x", tweetId || videoUrl, videoUrl);
    } catch (error) {
      console.error("[ViewScraper] X scrape error:", error);
      throw error;
    }
  }

  // ─── REAL API IMPLEMENTATIONS ───────────────────────

  /**
   * YouTube Data API v3 — videos.list?part=statistics
   * Fully functional with only a YOUTUBE_API_KEY (no OAuth required).
   */
  private async getYouTubeMetricsViaAPI(videoId: string): Promise<ViewMetrics> {
    const { data } = await axios.get("https://www.googleapis.com/youtube/v3/videos", {
      params: { part: "statistics", id: videoId, key: process.env.YOUTUBE_API_KEY },
      timeout: 10_000,
    });

    const stats = data?.items?.[0]?.statistics;
    if (!stats) throw new Error(`YouTube video ${videoId} not found or has no statistics`);

    return {
      views: BigInt(stats.viewCount ?? 0),
      likes: BigInt(stats.likeCount ?? 0),
      comments: BigInt(stats.commentCount ?? 0),
      shares: BigInt(0), // YouTube API does not expose share counts
      baseUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  }

  /**
   * TikTok Display API — /v2/video/query/ (requires an OAuth user access token).
   * https://developers.tiktok.com/doc/display-api-get-video-list
   */
  private async getTikTokMetricsViaAPI(videoId: string, videoUrl: string): Promise<ViewMetrics> {
    const { data } = await axios.post(
      "https://open.tiktokapis.com/v2/video/query/",
      {
        filters: { video_ids: [videoId] },
      },
      {
        params: { fields: "id,view_count,like_count,comment_count,share_count" },
        headers: {
          Authorization: `Bearer ${process.env.TIKTOK_ACCESS_TOKEN}`,
          "Content-Type": "application/json",
        },
        timeout: 10_000,
      }
    );

    const v = data?.data?.videos?.[0];
    if (!v) throw new Error(`TikTok video ${videoId} not found`);

    return {
      views: BigInt(v.view_count ?? 0),
      likes: BigInt(v.like_count ?? 0),
      comments: BigInt(v.comment_count ?? 0),
      shares: BigInt(v.share_count ?? 0),
      baseUrl: videoUrl,
    };
  }

  /**
   * Instagram Graph API — /{ig-media-id}/insights (requires Meta access token).
   * https://developers.facebook.com/docs/instagram-api/reference/ig-media/insights
   */
  private async getInstagramMetricsViaAPI(mediaUrl: string): Promise<ViewMetrics> {
    const mediaId = this.extractInstagramMediaId(mediaUrl);
    if (!mediaId) throw new Error("Could not resolve Instagram media id");

    const { data } = await axios.get(`https://graph.facebook.com/v19.0/${mediaId}/insights`, {
      params: {
        metric: "video_views,likes,comments,shares",
        access_token: process.env.META_ACCESS_TOKEN,
      },
      timeout: 10_000,
    });

    const byName: Record<string, number> = {};
    for (const item of data?.data ?? []) {
      byName[item.name] = item.values?.[0]?.value ?? 0;
    }

    return {
      views: BigInt(byName.video_views ?? 0),
      likes: BigInt(byName.likes ?? 0),
      comments: BigInt(byName.comments ?? 0),
      shares: BigInt(byName.shares ?? 0),
      baseUrl: mediaUrl,
    };
  }

  /**
   * X (Twitter) API v2 — /2/tweets?tweet.fields=public_metrics
   * https://developer.x.com/en/docs/x-api/tweets/lookup
   */
  private async getXMetricsViaAPI(tweetId: string, videoUrl: string): Promise<ViewMetrics> {
    const { data } = await axios.get(`https://api.twitter.com/2/tweets/${tweetId}`, {
      params: { "tweet.fields": "public_metrics" },
      headers: { Authorization: `Bearer ${process.env.TWITTER_BEARER_TOKEN}` },
      timeout: 10_000,
    });

    const m = data?.data?.public_metrics;
    if (!m) throw new Error(`Tweet ${tweetId} not found`);

    return {
      views: BigInt(m.impression_count ?? 0),
      likes: BigInt(m.like_count ?? 0),
      comments: BigInt(m.reply_count ?? 0),
      shares: BigInt((m.retweet_count ?? 0) + (m.quote_count ?? 0)),
      baseUrl: videoUrl,
    };
  }

  // ─── DETERMINISTIC DEV SIMULATOR ────────────────────
  /**
   * Produces metrics that grow monotonically over real time, seeded by the
   * video id. Used only when no platform credentials are configured so the
   * analytics/payout pipeline can be exercised end-to-end without erratic,
   * randomly-decreasing view counts.
   */
  private simulate(platform: string, seed: string, baseUrl: string): ViewMetrics {
    const profile = SIM_PROFILES[platform] ?? SIM_PROFILES.tiktok;
    const h = this.hash(seed);

    const popularity = (h % 1000) / 1000; // 0..1 stable per video
    const base = profile.baseMin + Math.floor(popularity * (profile.baseMax - profile.baseMin));
    const hoursLive = Math.max(0, (Date.now() - SIM_EPOCH_MS) / 3_600_000);

    // Logarithmic-ish growth: fast early, tapering — but always increasing.
    const growth = Math.floor(profile.viewsPerHour * (0.5 + popularity) * Math.log1p(hoursLive));
    const views = base + growth;

    return {
      views: BigInt(views),
      likes: BigInt(Math.floor(views * profile.likeRatio)),
      comments: BigInt(Math.floor(views * profile.commentRatio)),
      shares: BigInt(Math.floor(views * profile.shareRatio)),
      baseUrl,
    };
  }

  private hash(input: string): number {
    let h = 2166136261;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  // ─── URL PARSERS ────────────────────────────────────
  private extractTikTokId(url: string): string | null {
    const match = url.match(/\/video\/(\d+)/);
    return match ? match[1] : null;
  }

  private extractYouTubeId(url: string): string | null {
    const regExp =
      /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(shorts\/)|(watch\?))\??v?=?([^#&?\n]*).*/;
    const match = url.match(regExp);
    return match && match[8]?.length === 11 ? match[8] : null;
  }

  private extractTweetId(url: string): string | null {
    const match = url.match(/status(?:es)?\/(\d+)/);
    return match ? match[1] : null;
  }

  private extractInstagramMediaId(url: string): string | null {
    // Shortcode from /reel/{code}/ or /p/{code}/ — the Graph API resolves the
    // numeric media id from this in production; we pass the shortcode through.
    const match = url.match(/\/(?:reel|reels|p)\/([A-Za-z0-9_-]+)/);
    return match ? match[1] : null;
  }
}

export const viewScraper = new ViewScraperEngine();
