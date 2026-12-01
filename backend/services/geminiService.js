const { GoogleGenerativeAI, SchemaType } = require("@google/generative-ai");
const fs = require("fs");
const path = require("path");

const MODEL_NAME = "gemini-2.5-flash";

// Load audit rules once at startup instead of reading from disk on every request
let auditRulesData = "{}";
try {
  auditRulesData = fs.readFileSync(path.join(__dirname, "../data/rules.json"), "utf8");
} catch (err) {
  console.error("[Gemini] Could not read rules.json at startup", err);
}

// Support multiple API keys (comma-separated in GEMINI_API_KEYS) or single GEMINI_API_KEY
const getApiKeys = () => {
  const keysEnv = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || "";
  return keysEnv.split(",").map((k) => k.trim()).filter((k) => k.length > 0);
};

let currentKeyIndex = 0;

/**
 * Wrapper to execute a Gemini call. If a quota/rate-limit error occurs,
 * it catches the error, swaps to the next API key, and continues trying
 * until it exhausts all available keys.
 */
async function withKeyRotation(actionFn) {
  const keys = getApiKeys();
  if (keys.length === 0) {
    throw new Error("No Gemini API keys configured in environment.");
  }

  let lastError;

  for (let attempt = 0; attempt < keys.length; attempt++) {
    try {
      const activeKey = keys[currentKeyIndex];
      const genAI = new GoogleGenerativeAI(activeKey);

      // Attempt the call with the current key
      return await actionFn(genAI);
    } catch (error) {
      lastError = error;
      const keySnippet = keys[currentKeyIndex].slice(-4);
      console.error(`[Gemini] Error with key ending in ...${keySnippet}: ${error.message}`);

      // Check if it's a rate limit or quota error
      const isRateLimit =
        error.status === 429 ||
        error.message.includes("429") ||
        error.message.includes("quota") ||
        error.message.includes("exhausted") ||
        error.message.includes("limit");

      if (isRateLimit) {
        console.log("[Gemini] Hit rate limit/quota. Swapping to next API key...");
        currentKeyIndex = (currentKeyIndex + 1) % keys.length;
        continue;
      }

      // If it's not a rate limit error (e.g. bad prompt, validation error), throw immediately
      throw error;
    }
  }

  throw new Error(`All ${keys.length} Gemini API keys failed (Rate Limit). Last error: ${lastError.message}`);
}

const MIME_MAP = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function getImageMimeType(imagePath) {
  const ext = path.extname(imagePath).toLowerCase();
  return MIME_MAP[ext] || "image/jpeg";
}

function parseJsonResponse(text) {
  try {
    return JSON.parse(text);
  } catch {
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[1].trim());
    }
    throw new Error(`Failed to parse Gemini response as JSON: ${text.substring(0, 200)}`);
  }
}

const structuredFieldProperties = {
  party_name: {
    type: SchemaType.STRING,
    nullable: true,
    description: "Counterparty business/shop name (seller for purchase receipts, buyer for sales invoices).",
  },
  party_pan: {
    type: SchemaType.STRING,
    nullable: true,
    description: "Exactly 9-digit PAN number, or null if not found or invalid.",
  },
  invoice_number: {
    type: SchemaType.STRING,
    nullable: true,
  },
  date: {
    type: SchemaType.STRING,
    nullable: true,
    description: "Date in AD Gregorian YYYY-MM-DD format, or null if unparseable.",
  },
  date_bs: {
    type: SchemaType.STRING,
    nullable: true,
    description: "Nepali Bikram Sambat date in YYYY-MM-DD format, or null if not found.",
  },
  items: {
    type: SchemaType.ARRAY,
    items: {
      type: SchemaType.OBJECT,
      properties: {
        description: { type: SchemaType.STRING },
        quantity: { type: SchemaType.NUMBER },
        unit_price: { type: SchemaType.NUMBER },
        amount: { type: SchemaType.NUMBER },
        vat_applicable: { type: SchemaType.BOOLEAN },
      },
      required: ["description", "quantity", "unit_price", "amount", "vat_applicable"],
    },
  },
  subtotal: {
    type: SchemaType.NUMBER,
    nullable: true,
    description: "Amount before VAT, or null.",
  },
  vat_amount: {
    type: SchemaType.NUMBER,
    description: "VAT/tax amount, or 0 if no VAT found.",
  },
  total: {
    type: SchemaType.NUMBER,
    description: "Final total amount.",
  },
  transaction_type: {
    type: SchemaType.STRING,
    enum: ["domestic", "export", "exempt", "import"],
  },
  confidence: {
    type: SchemaType.STRING,
    enum: ["high", "medium", "low"],
  },
  notes: {
    type: SchemaType.ARRAY,
    items: { type: SchemaType.STRING },
    description: "Compliance violations found based on the Nepal Tax Invoice Audit Rules.",
  },
};

const STRUCTURED_REQUIRED_FIELDS = [
  "party_name",
  "party_pan",
  "invoice_number",
  "date",
  "date_bs",
  "items",
  "subtotal",
  "vat_amount",
  "total",
  "transaction_type",
  "confidence",
  "notes",
];

const structuredReceiptSchema = {
  type: SchemaType.OBJECT,
  properties: structuredFieldProperties,
  required: STRUCTURED_REQUIRED_FIELDS,
};

const fullReceiptResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    raw_text: {
      type: SchemaType.STRING,
      description:
        "All visible text transcribed verbatim from the receipt/invoice image, preserving layout with line breaks and transliterating Devanagari alongside the original.",
    },
    ...structuredFieldProperties,
  },
  required: ["raw_text", ...STRUCTURED_REQUIRED_FIELDS],
};

function buildAuditInstructions() {
  return `Context:
- Nepal uses 13% VAT on taxable goods/services
- PAN (Permanent Account Number) is a 9-digit number
- Dates may be in BS (Bikram Sambat) Nepali calendar or AD (Gregorian).
- For "date", convert the date to AD Gregorian YYYY-MM-DD format if possible.
- For "date_bs", extract the Nepali Bikram Sambat date (e.g. 2080-03-15 or 2081/01/12) as a normalized YYYY-MM-DD string.
- Amounts are in NPR (Nepali Rupees)
- "Bill No" or "Invoice No" or "बिल नं" refers to the invoice number
- If vatAmount is 0 on a sales invoice, classify transactionType as "export".

Audit Rules Context (JSON):
${auditRulesData}

Rules:
- If you cannot confidently extract a field, set it to null
- If the receipt has no clear item breakdown, create a single item with the total amount
- Set confidence to "high" if most fields are clearly readable, "medium" if some fields required interpretation, "low" if major fields are missing or unclear
- party_pan must be exactly 9 digits if present, otherwise null
- Compute subtotal as (total - vat_amount) if not explicitly stated
- If no VAT is mentioned, set vat_amount to 0 and all items to vat_applicable: false
- Determine transaction_type: default is "domestic". Set to "exempt" if no VAT is applicable, "import" if from outside Nepal, or "export" if sent outside Nepal.
- In "notes", carefully evaluate the invoice against the Audit Rules. Include clear, concise explanations of any rule violations found. If no violations exist, return an empty array.`;
}

/**
 * Raw OCR — extract all visible text from the receipt image.
 */
async function extractRawText(imagePath) {
  const imageBuffer = await fs.promises.readFile(imagePath);
  const base64Image = imageBuffer.toString("base64");
  const mimeType = getImageMimeType(imagePath);

  return await withKeyRotation(async (genAI) => {
    const model = genAI.getGenerativeModel({ model: MODEL_NAME });

    const prompt = `You are an OCR system. Extract ALL visible text from this receipt/invoice image exactly as it appears.
Include every line of text you can see — headers, item descriptions, quantities, prices, totals, dates, PAN numbers, invoice numbers, tax breakdowns, etc.
Preserve the original layout structure as much as possible using line breaks.
Do NOT interpret, summarize, or restructure the text. Just transcribe everything you see.
If any text is in Devanagari (Nepali), transliterate it to English alongside the original.`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType,
        },
      },
    ]);

    const response = await result.response;
    return response.text();
  });
}

/**
 * Structure raw OCR text into the receipt JSON schema.
 */
async function structureReceiptData(rawText) {
  return await withKeyRotation(async (genAI) => {
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: structuredReceiptSchema,
      },
    });

    const prompt = `You are a Nepali tax document parser and auditor. Analyze the following OCR text from a Nepali business receipt or invoice and extract structured data.
Additionally, you MUST audit the invoice against the provided "Nepal Tax Invoice Audit Rules" and list any violations in the "notes" array.

${buildAuditInstructions()}

OCR Text:
---
${rawText}
---`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return parseJsonResponse(response.text());
  });
}

/**
 * Single-call multimodal pipeline: image -> { rawText, structured }
 */
async function processReceipt(imagePath) {
  console.log(`[Gemini] Processing receipt image in single multimodal call: ${imagePath}`);
  const imageBuffer = await fs.promises.readFile(imagePath);
  const base64Image = imageBuffer.toString("base64");
  const mimeType = getImageMimeType(imagePath);

  const parsed = await withKeyRotation(async (genAI) => {
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: fullReceiptResponseSchema,
      },
    });

    const prompt = `You are an OCR system, Nepali tax document parser, and auditor.
Inspect the attached receipt/invoice image and:
1. In "raw_text", transcribe ALL visible text verbatim, preserving layout with line breaks. If any text is in Devanagari (Nepali), transliterate it to English alongside the original.
2. Extract all structured invoice fields and audit the invoice against the "Nepal Tax Invoice Audit Rules", listing any violations in "notes".

${buildAuditInstructions()}`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType,
        },
      },
    ]);

    const response = await result.response;
    return parseJsonResponse(response.text());
  });

  const { raw_text: rawText = "", ...structured } = parsed;
  console.log(`[Gemini] Receipt processed (${rawText.length} chars OCR, confidence: ${structured.confidence})`);

  return { rawText, structured };
}

module.exports = {
  extractRawText,
  structureReceiptData,
  processReceipt,
};
