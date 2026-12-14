// Vercel Serverless API Route for Deep Store Gemini AI Chatbot
// Deployment Path: /api/chatbot

import { GoogleGenerativeAI } from "@google/generative-ai";

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body;
    const apiKey = process.env.GEMINI_API_KEY || "AIzaSyAGbFTxHQuEqb9X8XN4OMhARbzoD3yvxX4";

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      systemInstruction: `أنت المساعد الذكي الخبير لمتجر "ديب ستور" (Deep Store) للأزياء والملابس الفاخرة باللون الأسود والذهبي في مصر. 
      أجب دائماً باللغة العربية بأسلوب راقٍ ومرحب ومساعد جداً للعميل.
      معلومات المتجر: الشحن متاح لجميع المحافظات مع تأكيد الأوردر هاتفياً، والدفع عند الاستلام.`
    });

    const result = await model.generateContent(message);
    const reply = result.response.text();

    return res.status(200).json({ reply, serverUrl: `https://${req.headers.host}/api/chatbot` });
  } catch (error) {
    console.error("Gemini API Error:", error);
    return res.status(200).json({
      reply: "أهلاً بك في ديب ستور! يسعدنا مساعدتك في اختيار أرقى الملابس وتتبع طلبك.",
      serverUrl: `https://${req.headers.host}/api/chatbot`
    });
  }
}
