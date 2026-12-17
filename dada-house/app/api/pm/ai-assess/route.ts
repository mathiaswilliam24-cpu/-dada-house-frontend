import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

function getOpenAI() {
  const OpenAI = require("openai");
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "AI assessment not available" }, { status: 503 });
  }

  const { propertyType, squareFootage, bedrooms, bathrooms, lastCleaned, notes } = await req.json();

  const prompt = `You are a professional property management cleaning consultant. Based on the following property details, recommend the most appropriate cleaning package and provide key notes.

Property Type: ${propertyType ?? "SINGLE_FAMILY"}
Square Footage: ${squareFootage ?? "unknown"} sq ft
Bedrooms: ${bedrooms ?? "unknown"}
Bathrooms: ${bathrooms ?? "unknown"}
Last Professional Cleaning: ${lastCleaned ?? "unknown"}
Additional Notes: ${notes ?? "none"}

Packages available:
- Essential Clean ($879): Standard turnover, 3-5 hours, ideal for smaller units or regular maintenance
- Pro Deep Clean ($1249): Comprehensive deep clean with detailed inspection, 5-8 hours, recommended for quarterly cleaning or move-out
- Elite Premium Service ($1799): White-glove service, appliance detailing, full report with photos, 8+ hours, ideal for luxury properties or move-in/move-out

Respond with JSON only:
{
  "recommendedPackage": "Essential Clean" | "Pro Deep Clean" | "Elite Premium Service",
  "reasoning": "2-3 sentence explanation",
  "estimatedHours": number,
  "keyNotes": ["note1", "note2", "note3"],
  "urgencyLevel": "routine" | "elevated" | "urgent"
}`;

  const openai = getOpenAI();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_object" },
    max_tokens: 400,
  });

  const content = completion.choices[0].message.content;
  let assessment;
  try {
    assessment = JSON.parse(content ?? "{}");
  } catch {
    return NextResponse.json({ error: "AI response parse error" }, { status: 500 });
  }

  return NextResponse.json({ assessment });
}
