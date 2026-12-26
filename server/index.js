import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import pdfParse from "pdf-parse";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const dataDir = path.join(root, "data");
const uploadDir = path.join(root, "uploads");
await fs.mkdir(dataDir, { recursive: true });
await fs.mkdir(uploadDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(uploadDir));

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 25 * 1024 * 1024, files: 20 }
});

async function readStore(name) {
  try {
    return JSON.parse(await fs.readFile(path.join(dataDir, `${name}.json`), "utf8"));
  } catch {
    return [];
  }
}

async function writeStore(name, value) {
  await fs.writeFile(path.join(dataDir, `${name}.json`), JSON.stringify(value, null, 2));
}

function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function callAI(system, prompt, images = []) {
  const provider = (process.env.AI_PROVIDER || "openai").toLowerCase();
  const model = process.env.AI_MODEL || "gpt-4o-mini";
  let url;
  let headers;
  let body;

  if (provider === "openrouter" && process.env.OPENROUTER_API_KEY) {
    url = "https://openrouter.ai/api/v1/chat/completions";
    headers = {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3001",
      "X-Title": process.env.OPENROUTER_APP_NAME || "AssessAI"
    };
    body = {
      model: process.env.OPENROUTER_MODEL || "openrouter/free",
      messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.2
    };
  } else if (provider === "xai" && process.env.XAI_API_KEY) {
    url = "https://api.x.ai/v1/chat/completions";
    headers = { "content-type": "application/json", authorization: `Bearer ${process.env.XAI_API_KEY}` };
    body = { model: process.env.AI_MODEL || "grok-3-mini", messages: [{ role: "system", content: system }, { role: "user", content: prompt }], response_format: { type: "json_object" }, temperature: 0.2 };
  } else if (provider === "anthropic" && process.env.ANTHROPIC_API_KEY) {
    url = "https://api.anthropic.com/v1/messages";
    headers = {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01"
    };
    body = { model: process.env.AI_MODEL || "claude-3-5-sonnet-latest", max_tokens: 6000, system, messages: [{ role: "user", content: prompt }] };
  } else if (provider === "gemini" && process.env.GEMINI_API_KEY) {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
    headers = { "content-type": "application/json" };
    body = { system_instruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }] };
  } else if (process.env.OPENAI_API_KEY) {
    url = "https://api.openai.com/v1/chat/completions";
    headers = { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` };
    const content = [{ type: "text", text: prompt }];
    for (const image of images) content.push({ type: "image_url", image_url: { url: `data:${image.mime};base64,${image.data}` } });
    body = { model, messages: [{ role: "system", content: system }, { role: "user", content }], response_format: { type: "json_object" }, temperature: 0.2 };
  } else {
    return null;
  }

  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`AI provider error ${response.status}: ${await response.text()}`);
  const result = await response.json();
  if (provider === "anthropic") return result.content?.map((item) => item.text || "").join("");
  if (provider === "gemini") return result.candidates?.[0]?.content?.parts?.map((item) => item.text || "").join("");
  return result.choices?.[0]?.message?.content || "";
}

async function webSearch(query) {
  if (process.env.SEARCH_PROVIDER === "serper" && process.env.SERPER_API_KEY) {
    const response = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: { "X-API-KEY": process.env.SERPER_API_KEY, "content-type": "application/json" },
      body: JSON.stringify({ q: query, num: 8 })
    });
    const data = await response.json();
    return (data.organic || []).map((item) => ({ title: item.title, url: item.link, snippet: item.snippet }));
  }
  if (process.env.SEARCH_PROVIDER === "bing" && process.env.BING_SEARCH_API_KEY) {
    const response = await fetch(`https://api.bing.microsoft.com/v7.0/search?q=${encodeURIComponent(query)}&count=8`, {
      headers: { "Ocp-Apim-Subscription-Key": process.env.BING_SEARCH_API_KEY }
    });
    const data = await response.json();
    return (data.webPages?.value || []).map((item) => ({ title: item.name, url: item.url, snippet: item.snippet }));
  }
  return [];
}

function fallbackAssessment(params) {
  const topic = params.topic || "General Knowledge";
  const count = Math.max(1, Math.min(50, Number(params.questionCount) || 10));
  const questions = [];
  for (let i = 1; i <= count; i++) {
    const type = i % 5 === 0 ? "short_answer" : "multiple_choice";
    questions.push({
      id: uid("q"),
      number: i,
      type,
      text: type === "short_answer"
        ? `Explain one important concept related to ${topic}.`
        : `Which option best relates to a key concept in ${topic}?`,
      options: type === "multiple_choice" ? ["Option A", "Option B", "Option C", "Option D"] : [],
      answer: type === "multiple_choice" ? "Option A" : `Provide a relevant explanation of ${topic}.`,
      solution: type === "multiple_choice" ? "Option A is the intended answer." : "Answers should contain accurate, topic-specific information.",
      marks: Number(params.marksPerQuestion) || 1
    });
  }
  return questions;
}

function parseJson(text, fallback) {
  if (!text) return fallback;
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    return JSON.parse(start >= 0 ? text.slice(start, end + 1) : text);
  } catch {
    return fallback;
  }
}

app.get("/api/health", (_req, res) => res.json({
  status: "ok",
  aiConfigured: Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY),
  searchConfigured: Boolean(process.env.SERPER_API_KEY || process.env.BING_SEARCH_API_KEY)
}));

app.post("/api/generate", async (req, res) => {
  try {
    const params = req.body;
    const sources = await webSearch(params.topic ? `${params.topic} ${params.grade || ""} assessment concepts` : "");
    const fallbackQuestions = fallbackAssessment(params);
    const prompt = `Create an assessment for this topic and configuration.
Return JSON only with keys title, description, questions, template.
questions must contain id, number, type, text, options, answer, solution, marks.
Configuration: ${JSON.stringify(params)}
Supporting sources: ${JSON.stringify(sources)}
Do not invent citations.`;
    let generated = null;
    try {
      const aiText = await callAI("You are an expert assessment designer. Produce valid JSON.", prompt);
      generated = parseJson(aiText, null);
    } catch (error) {
      console.warn(error.message);
    }
    const questions = (generated?.questions?.length ? generated.questions : fallbackQuestions).map((q, i) => ({
      id: q.id || uid("q"),
      number: i + 1,
      type: q.type || "short_answer",
      text: q.text || "",
      options: Array.isArray(q.options) ? q.options : [],
      answer: q.answer || "",
      solution: q.solution || "",
      marks: Number(q.marks) || 1
    }));
    const assessment = {
      id: uid("assessment"),
      title: generated?.title || `${params.topic || "General"} Assessment`,
      description: generated?.description || "AI-generated assessment",
      topic: params.topic || "",
      grade: params.grade || "",
      language: params.language || "English",
      duration: Number(params.duration) || 60,
      status: "draft",
      questions,
      sources,
      template: generated?.template || { pageSize: "A4", orientation: "portrait", header: true, columns: 1 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const assessments = await readStore("assessments");
    assessments.unshift(assessment);
    await writeStore("assessments", assessments);
    res.status(201).json(assessment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/upload", upload.array("files", 20), async (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({ error: "At least one file is required" });
    let sourceText = "";
    const assets = [];
    const images = [];

    for (const file of req.files) {
      const mime = file.mimetype;
      if (mime === "application/pdf") {
        const buffer = await fs.readFile(file.path);
        const parsed = await pdfParse(buffer);
        sourceText += `\n\n${parsed.text}`;
      } else if (mime.startsWith("image/")) {
        const buffer = await fs.readFile(file.path);
        images.push({ mime, data: buffer.toString("base64") });
      }
      assets.push({ name: file.originalname, mime, path: `/uploads/${file.filename}`, size: file.size });
    }

    const prompt = `Extract and transform this source into an assessment.
Return JSON with title, description, questions, template.
Each question must have id, number, type, text, options, answer, solution, marks.
Preserve source structure, numbering, marks, section instructions, and question types.
Source text: ${sourceText.slice(0, 120000)}
`;
    let generated = null;
    try {
      const aiText = await callAI(
        "You extract assessment documents into structured editable JSON. Preserve format and never return markdown.",
        prompt,
        images
      );
      generated = parseJson(aiText, null);
    } catch (error) {
      console.warn(error.message);
    }
    const fallback = sourceText
      ? [{ id: uid("q"), number: 1, type: "short_answer", text: "Review extracted source content and create questions.", options: [], answer: "", solution: "", marks: 1 }]
      : fallbackAssessment({ topic: "Uploaded document", questionCount: 5 });
    const questions = (generated?.questions?.length ? generated.questions : fallback).map((q, i) => ({
      id: q.id || uid("q"), number: i + 1, type: q.type || "short_answer", text: q.text || "",
      options: Array.isArray(q.options) ? q.options : [], answer: q.answer || "", solution: q.solution || "", marks: Number(q.marks) || 1
    }));
    const assessment = {
      id: uid("assessment"),
      title: generated?.title || req.files[0].originalname.replace(/\.[^.]+$/, ""),
      description: generated?.description || "Extracted from uploaded source",
      grade: generated?.grade || "Grade 4",
      sourceText: sourceText.slice(0, 100000),
      assets,
      status: "draft",
      questions,
      sources: [],
      template: generated?.template || { pageSize: "A4", orientation: "portrait", header: true, columns: 1 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const assessments = await readStore("assessments");
    assessments.unshift(assessment);
    await writeStore("assessments", assessments);
    res.status(201).json(assessment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/assessments", async (_req, res) => {
  res.json(await readStore("assessments"));
});

app.get("/api/assessments/:id", async (req, res) => {
  const assessment = (await readStore("assessments")).find((item) => item.id === req.params.id);
  if (!assessment) return res.status(404).json({ error: "Assessment not found" });
  res.json(assessment);
});

app.put("/api/assessments/:id", async (req, res) => {
  const assessments = await readStore("assessments");
  const index = assessments.findIndex((item) => item.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: "Assessment not found" });
  assessments[index] = { ...assessments[index], ...req.body, updatedAt: new Date().toISOString() };
  await writeStore("assessments", assessments);
  res.json(assessments[index]);
});

async function buildPdf(assessment, includeAnswers) {
  const pdf = await PDFDocument.create();
  let page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const margin = 50;
  let y = 790;

  const draw = (text, size = 11, isBold = false) => {
    const words = String(text || "").replace(/\r/g, "").split(/\s+/);
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) > 495) {
        if (y < 65) { page = pdf.addPage([595.28, 841.89]); y = 790; }
        page.drawText(line, { x: margin, y, size, font: isBold ? bold : font, color: rgb(0.12, 0.15, 0.22) });
        y -= size + 7;
        line = word;
      } else line = test;
    }
    if (line) {
      if (y < 65) { page = pdf.addPage([595.28, 841.89]); y = 790; }
      page.drawText(line, { x: margin, y, size, font: isBold ? bold : font, color: rgb(0.12, 0.15, 0.22) });
      y -= size + 8;
    }
  };

  draw(assessment.title || "Assessment", 18, true);
  draw(assessment.description || "", 10);
  draw(`Duration: ${assessment.duration || 60} minutes   Total marks: ${assessment.questions.reduce((sum, q) => sum + Number(q.marks || 0), 0)}`, 10, true);
  y -= 12;

  assessment.questions.forEach((q, i) => {
    draw(`${i + 1}. ${q.text}`, 11, true);
    if (!includeAnswers && q.options?.length) q.options.forEach((option, index) => draw(`   ${String.fromCharCode(65 + index)}. ${option}`, 10));
    if (!includeAnswers) y -= 5;
    if (includeAnswers) {
      draw(`Answer: ${q.answer || "Not provided"}`, 10);
      if (q.solution) draw(`Solution: ${q.solution}`, 9);
    }
    y -= 8;
  });
  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

app.get("/api/assessments/:id/pdf", async (req, res) => {
  const assessment = (await readStore("assessments")).find((item) => item.id === req.params.id);
  if (!assessment) return res.status(404).json({ error: "Assessment not found" });
  const includeAnswers = req.query.answers === "true";
  const pdf = await buildPdf(assessment, includeAnswers);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${assessment.title.replace(/[^\w-]+/g, "-")}-${includeAnswers ? "answer-key" : "question-paper"}.pdf"`);
  res.send(pdf);
});

app.get("/api/templates", async (_req, res) => {
  res.json(await readStore("templates"));
});

app.post("/api/templates", async (req, res) => {
  const assessments = await readStore("assessments");
  const assessment = assessments.find((item) => item.id === req.body.assessmentId);
  if (!assessment) return res.status(404).json({ error: "Assessment not found" });

  const template = {
    id: uid("template"),
    name: req.body.name || assessment.title,
    grade: req.body.grade || assessment.grade || "Grade 4",
    subject: assessment.description || "",
    duration: assessment.template?.time || "1 hour 30 minutes",
    maximumMarks: assessment.template?.maximum_marks || assessment.questions.reduce((sum, q) => sum + Number(q.marks || 0), 0),
    instructions: assessment.template?.instructions || "",
    pageSize: "A4",
    orientation: "portrait",
    header: true,
    answerKeySeparate: true,
    sections: assessment.sourceText
      ? [...new Set(
          assessment.sourceText
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => /^SECTION [A-F]\b/i.test(line))
        )]
      : [],
    structure: assessment.questions.map((q) => ({
      type: q.type,
      marks: q.marks,
      textStyle: "question"
    })),
    sourceAssessmentId: assessment.id,
    createdAt: new Date().toISOString()
  };
  const templates = await readStore("templates");
  templates.unshift(template);
  await writeStore("templates", templates);
  res.status(201).json(template);
});

app.post("/api/assessments/:id/publish", async (req, res) => {
  const assessments = await readStore("assessments");
  const index = assessments.findIndex((item) => item.id === req.params.id);
  if (index < 0) return res.status(404).json({ error: "Assessment not found" });
  assessments[index].status = "published";
  assessments[index].publishedAt = new Date().toISOString();
  await writeStore("assessments", assessments);
  res.json(assessments[index]);
});

app.post("/api/assessments/:id/submit", async (req, res) => {
  const assessments = await readStore("assessments");
  const assessment = assessments.find((item) => item.id === req.params.id);
  if (!assessment) return res.status(404).json({ error: "Assessment not found" });
  let score = 0;
  let maxScore = 0;
  const answers = req.body.answers || {};
  assessment.questions.forEach((q) => {
    const points = Number(q.marks) || 0;
    maxScore += points;
    if (q.answer && String(answers[q.id] || "").trim().toLowerCase() === String(q.answer).trim().toLowerCase()) score += points;
  });
  const submission = { id: uid("submission"), assessmentId: assessment.id, answers, score, maxScore, submittedAt: new Date().toISOString() };
  const submissions = await readStore("submissions");
  submissions.unshift(submission);
  await writeStore("submissions", submissions);
  res.status(201).json(submission);
});

app.use(express.static(path.join(root, "dist")));
app.get("*", (_req, res) => res.sendFile(path.join(root, "dist", "index.html")));

const port = Number(process.env.PORT) || 3001;
app.listen(port, () => console.log(`AssessAI server running at http://localhost:${port}`));
