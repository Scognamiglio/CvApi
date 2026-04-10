require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

class Gemini {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    this.model = this.genAI.getGenerativeModel({
      model: "gemini-flash-latest",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    this.context = [];
  }

  hydrateContext(line) {
    line = Array.isArray(line) ? line : [line];
    this.context = [...this.context, ...line];
  }

  clearContext() {
    this.context = [];
  }

  formatContext() {
    return this.context.length === 0
      ? ""
      : `context:\n- ${this.context.join("\n- ")}\n\n`;
  }


  async send(prompt) {
      try {
          const fullPrompt = this.formatContext() + prompt;
          const result = await this.model.generateContent(fullPrompt);
          const response = await result.response;
          let text = response.text().trim();

          if (text.startsWith("```")) {
              text = text.replace(/^```json?|```$/g, "").trim();
          }

          return text;
      } catch (error) {
          console.error("Erreur API Gemini:", error);
          throw new Error("L'IA n'a pas pu répondre : " + error.message);
      }
  }
}

module.exports = Gemini;