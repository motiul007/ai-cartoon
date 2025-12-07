// app/api/generate/route.js
import { NextResponse } from "next/server";
import { runAI } from "@/lib/ai";

/**
 * Small mapping of style → prompt fragments you can expand.
 * Keep the prompt instructive: mention "preserve facial features" and the chosen style.
 */
const STYLE_PROMPTS = {
  Pixar: "Cartoon portrait of the person in the uploaded photo — preserve facial features and likeness, Pixar-like 3D stylized portrait, soft lighting, astronaut suit",
  Anime: "Cartoon portrait of the person in the uploaded photo — preserve facial features and likeness, Anime style, clean line art, soft shading",
  Disney: "Cartoon portrait of the person in the uploaded photo — preserve facial features and likeness, classic Disney feature animation style, warm colors",
  Chibi: "Chibi-style portrait of the person in the uploaded photo — preserve key facial features, cute proportions, large eyes",
  "Studio Ghibli": "Cartoon portrait of the person in the uploaded photo — preserve facial features and likeness, Studio Ghibli inspired, painterly background",
  Comic: "Comic-book style portrait of the person in the uploaded photo — preserve facial features and likeness, halftone shading and bold lines",
};

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("image");
    const style = form.get("style")?.toString() || "Pixar";
    const promptOverride = form.get("prompt")?.toString();

    if (!file) {
      return NextResponse.json({ error: "No image file found in request" }, { status: 400 });
    }

    // convert file to Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // build prompt: prefer explicit prompt override, otherwise style mapping
    const prompt = promptOverride || STYLE_PROMPTS[style] || STYLE_PROMPTS["Pixar"];

    // optional: accept image_strength and guidance_scale from client
    const image_strength = form.get("image_strength") ? Number(form.get("image_strength")) : undefined;
    const guidance_scale = form.get("guidance_scale") ? Number(form.get("guidance_scale")) : undefined;

    // run AI
    const outputDataUrl = await runAI(buffer, { prompt, image_strength, guidance_scale });

    return NextResponse.json({ output: outputDataUrl });
  } catch (err) {
    console.error("API /generate error:", err);
    // try to return useful message if possible
    const message = err?.message || "Something went wrong";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
