import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const createCampaignSchema = z.object({
  title: z.string().min(3).max(255),
  description: z.string().min(10),
  brandName: z.string().min(2),
  category: z.enum(["GAMING", "FILM", "SPORTS", "BRAND_PRODUCT", "PODCAST", "OTHER"]),
  type: z.enum(["CPM", "BOUNTY"]),
  baseCpm: z.number().positive(),
  totalBudget: z.number().positive(),
  platforms: z.array(z.enum(["TIKTOK", "INSTAGRAM", "YOUTUBE", "X"])),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  requirements: z.string().optional(),
  minTier1Percentage: z.number().min(0).max(100).default(25),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
    });

    if (user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can create campaigns" },
        { status: 403 }
      );
    }

    const data = createCampaignSchema.parse(await req.json());

    const campaign = await prisma.campaign.create({
      data: {
        ...data,
        brandId: session.user.id,
        remainingBudget: data.totalBudget,
        platforms: data.platforms as any,
      },
    });

    return NextResponse.json(campaign, { status: 201 });
  } catch (error) {
    console.error("[POST /api/campaigns]", error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create campaign" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const type = searchParams.get("type");
    const status = searchParams.get("status") || "ACTIVE";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const where: any = { status, isPublic: true };
    if (category) where.category = category;
    if (type) where.type = type;

    const [campaigns, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        select: {
          id: true, title: true, brandName: true, coverImage: true,
          category: true, type: true, status: true,
          baseCpm: true, totalBudget: true, spentBudget: true, remainingBudget: true,
          platforms: true, startDate: true, endDate: true,
          _count: { select: { clipSubmissions: true } },
        },
      }),
      prisma.campaign.count({ where }),
    ]);

    return NextResponse.json({ 
      campaigns, 
      total, 
      page, 
      pages: Math.ceil(total / limit) 
    });
  } catch (err) {
    console.error("[GET /api/campaigns]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
