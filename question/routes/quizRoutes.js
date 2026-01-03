import express from "express";
import multer from "multer";
import pdfParse from "pdf-parse/lib/pdf-parse.js"; 
import Quiz from "../model/Quiz.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// POST /generate → generate quiz and coding lab from uploaded PDF
router.post("/generate", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    // 1️⃣ Extract and Clean Text
    const data = await pdfParse(req.file.buffer);
    const cleanText = data.text.replace(/[^\x20-\x7E\n]/g, "").trim().slice(0, 25000);

    const model = genAI.getGenerativeModel({
      model: "gemini-3-flash-preview", 
      generationConfig: { responseMimeType: "application/json", temperature: 0.4 }
    });

    const prompt = `
      You are an expert technical educator. Analyze the following text: "${cleanText}"
      TASK:
      1. Generate 5 MCQs.
      2. If coding/logic is present, generate ONE "practicalWork" challenge.
      3. Otherwise, set "practicalWork" to null.
      RETURN JSON FORMAT: { "questions": [...], "practicalWork": {...} }
    `;

    const result = await model.generateContent(prompt);
    const responseData = JSON.parse(result.response.text().replace(/```json|```/g, ""));

    const quiz = await Quiz.create({ 
      questions: responseData.questions,
      practicalWork: responseData.practicalWork 
    });

    res.status(201).json(quiz);
  } catch (err) {
    console.error("Route Error:", err);
    res.status(500).json({ error: "Generation failed." });
  }
});

// NEW: POST /explain-answer → Get instant AI reasoning for a question
router.post("/explain-answer", async (req, res) => {
  try {
    const { question, options, answer } = req.body;
    const model = genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });

    const prompt = `
      As an expert teacher, provide a concise 2-sentence explanation of why "${answer}" is the correct answer for the following question:
      "${question}"
      Options: ${options.join(", ")}
    `;

    const result = await model.generateContent(prompt);
    res.json({ explanation: result.response.text() });
  } catch (err) {
    res.status(500).json({ error: "Explanation failed." });
  }
});

router.get("/", async (req, res) => {
  const quizzes = await Quiz.find().sort({ createdAt: -1 });
  res.json(quizzes);
});

export default router;