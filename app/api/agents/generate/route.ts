import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { GeneratorInputSchema } from "@/lib/agents/schemas";
import { runGeneratorAgent } from "@/lib/agents/generatorAgent";

const RequestSchema = z.object({
  grade: GeneratorInputSchema.shape.grade,
  topic: GeneratorInputSchema.shape.topic,
  feedback: z.array(z.string()).optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const output = await runGeneratorAgent(
      { grade: parsed.data.grade, topic: parsed.data.topic },
      parsed.data.feedback
    );
    return NextResponse.json({ output });
  } catch (error) {
    console.error("Generator Agent failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Generator Agent failed" },
      { status: 502 }
    );
  }
}
