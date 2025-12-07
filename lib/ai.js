// lib/ai.js
import Replicate from "replicate";

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

// Helper: fetch a URL and convert to data URL using global fetch (Node 18+ / Next)
async function urlToDataUrl(url) {
  if (!url) throw new Error("Empty URL passed to urlToDataUrl");
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Failed to fetch output URL: ${resp.status}`);
  const ab = await resp.arrayBuffer();
  const buf = Buffer.from(ab);
  const mime = resp.headers.get("content-type") || "image/png";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

/**
 * Run the Kontekst model and normalize output to a base64 data URL
 * @param {Buffer} imageBuffer
 * @param {Object} opts - { prompt, guidance_scale, image_strength, model }
 */
export async function runAI(imageBuffer, opts = {}) {
  const base64 = imageBuffer.toString("base64");
  const prompt =
    opts.prompt ||
    "Cartoon portrait of the person in the uploaded photo — preserve facial features and likeness, stylized portrait";
  const guidance_scale = typeof opts.guidance_scale === "number" ? opts.guidance_scale : 7;
  const image_strength = typeof opts.image_strength === "number" ? opts.image_strength : 0.35;
  const model = opts.model || "black-forest-labs/flux-kontext-pro";

  const input = {
    prompt,
    input_image: `data:image/jpeg;base64,${base64}`,
    aspect_ratio: "match_input_image",
    output_format: "png",
    safety_tolerance: 2,
    prompt_upsampling: false,
    guidance_scale,
    image_strength,
  };

  try {
    const output = await replicate.run(model, { input });

    // 1) string
    if (typeof output === "string") {
      return await urlToDataUrl(output);
    }

    // 2) object with url() function
    if (output && typeof output.url === "function") {
      const maybeUrl = await output.url();
      return await urlToDataUrl(maybeUrl);
    }

    // 3) object with url string
    if (output && typeof output.url === "string") {
      return await urlToDataUrl(output.url);
    }

    // 4) array output
    if (Array.isArray(output)) {
      // array of strings
      const firstString = output.find((o) => typeof o === "string");
      if (firstString) return await urlToDataUrl(firstString);

      // array of objects with url
      const firstObjWithUrl = output.find((o) => o?.url);
      if (firstObjWithUrl) {
        if (typeof firstObjWithUrl.url === "function") {
          const u = await firstObjWithUrl.url();
          return await urlToDataUrl(u);
        }
        if (typeof firstObjWithUrl.url === "string") {
          return await urlToDataUrl(firstObjWithUrl.url);
        }
      }

      // array of Uint8Array-like buffers
      const firstUint8 = output.find((o) => o instanceof Uint8Array || o?.data instanceof Uint8Array);
      if (firstUint8) {
        const buf = Buffer.from(firstUint8.data ?? firstUint8);
        return `data:image/png;base64,${buf.toString("base64")}`;
      }
    }

    // 5) readable stream-like
    if (output && typeof output.getReader === "function") {
      const reader = output.getReader();
      const chunks = [];
      let done = false;
      while (!done) {
        const { value, done: d } = await reader.read();
        if (value) chunks.push(Buffer.from(value));
        done = d;
      }
      const buffer = Buffer.concat(chunks);
      return `data:image/png;base64,${buffer.toString("base64")}`;
    }

    // 6) raw Uint8Array
    if (output instanceof Uint8Array) {
      const buf = Buffer.from(output);
      return `data:image/png;base64,${buf.toString("base64")}`;
    }

    // Unknown: log and throw with helpful context
    console.error("runAI: unexpected model output shape:", {
      typeofOutput: typeof output,
      sample: (() => { try { return JSON.stringify(output).slice(0, 1000); } catch { return String(output).slice(0, 1000); } })(),
    });

    throw new Error("Unexpected output format from model (see server logs).");
  } catch (err) {
    console.error("runAI error:", err);
    throw err;
  }
}
