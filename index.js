const express = require("express");
const multer = require("multer");
require('module-alias/register');
const fs = require("fs");
const Gemini = require("@lib/Gemini.js");
const generateModernPDF = require("@lib/PdfGenerator"); 
const gemini = new Gemini();
require("dotenv").config();

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(express.json());

const { PDFExtract } = require('pdf.js-extract');
const pdfExtract = new PDFExtract();

async function extractTextFromPDF(dataBuffer) {
    try {
        const data = await pdfExtract.extractBuffer(dataBuffer, {});
        
        const text = data.pages
            .map(page => {
                return page.content
                    .map(item => item.str)
                    .join(' ');
            })
            .join('\n');
            
        return text;
    } catch (err) {
        throw new Error("Erreur d'extraction avec pdf.js-extract : " + err.message);
    }
}

app.post("/process-cv", upload.single("cv"), async (req, res) => {
    const filePath = req.file ? req.file.path : null;

    if (!filePath) {
        return res.status(400).json({ error: "Aucun fichier téléchargé." });
    }

    try {
        const dataBuffer = fs.readFileSync(filePath);
        const text = await extractTextFromPDF(dataBuffer);
        gemini.clearContext();
        gemini.hydrateContext([
            'You are a professional CV writer and parser.',
            'Extract ALL information from the provided CV text.',
            'Rewrite each professional experience description to be impact-oriented, professional, and at least 200 characters long.',
            'Keep descriptions realistic and factual based on the input.',
            'Structure the response as a valid JSON object with these exact keys: "profile" (object with name, email, phone, summary), "skills" (array of strings), "experiences" (array of objects with title, company, period, description), and "education" (array of objects with degree, school, year).',
            'Return ONLY the JSON object.',
            'Generates the CV in the language used'
        ]);

        try {
            const rawText = await gemini.send(`CV content : ${text}`);
            const finalJson = JSON.parse(rawText);

            // GÉNÉRATION DU PDF
            const pdfBuffer = await generateModernPDF(finalJson);

            // Option A : Envoyer le PDF en téléchargement direct
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', 'attachment; filename=cv_optimise.pdf');
            res.send(Buffer.from(pdfBuffer));

        } catch (err) {
            console.log(err)
            res.status(500).json({ error: "Erreur de traitement" });
        }

    } catch (err) {
        console.error("Erreur serveur:", err);
        res.status(500).json({ error: err.message || "Erreur interne du serveur" });
    } finally {
        // 6. Nettoyage du fichier temporaire
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    }
});

app.get("/", (req, res) => {
    res.send(`
    <html>
      <head>
        <title>CV Optimizer AI</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; line-height: 1.6; max-width: 800px; margin: auto; }
          form { background: #f9f9f9; padding: 20px; border-radius: 8px; border: 1px solid #ddd; }
          pre { background: #272822; color: #f8f8f2; padding: 15px; border-radius: 5px; overflow-x: auto; white-space: pre-wrap; }
          button { background: #007bff; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; }
          button:disabled { background: #ccc; }
          .success { color: #28a745; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>CV Optimizer AI</h1>
        <p>Uploadez votre CV en PDF pour enrichir vos descriptions et télécharger la version optimisée.</p>

        <form id="form">
          <input type="file" name="cv" accept="application/pdf" required />
          <button type="submit" id="btn">Générer le PDF optimisé</button>
        </form>

        <h2>Statut :</h2>
        <pre id="result">En attente de fichier...</pre>

        <script>
          const form = document.getElementById("form");
          const result = document.getElementById("result");
          const btn = document.getElementById("btn");

          form.addEventListener("submit", async (e) => {
            e.preventDefault();
            btn.disabled = true;
            result.className = "";
            result.textContent = "Analyse et génération du nouveau PDF en cours...";

            const formData = new FormData();
            const fileInput = form.querySelector("input");
            formData.append("cv", fileInput.files[0]);

            try {
              const res = await fetch("/process-cv", {
                method: "POST",
                body: formData
              });

              if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || "Erreur lors du traitement");
              }

              // On récupère la réponse sous forme de Blob (données binaires du PDF)
              const blob = await res.blob();
              
              // Création d'un lien temporaire pour le téléchargement
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "CV_Optimise.pdf"; // Nom du fichier final
              document.body.appendChild(a);
              a.click();
              
              // Nettoyage
              window.URL.revokeObjectURL(url);
              document.body.removeChild(a);

              result.className = "success";
              result.textContent = "Succès ! Le PDF optimisé a été généré et le téléchargement a démarré.";

            } catch (err) {
              result.textContent = "Erreur: " + err.message;
            } finally {
                btn.disabled = false;
            }
          });
        </script>
      </body>
    </html>
  `);
});

app.listen(3000, () => {
    console.log("🚀 Serveur démarré sur http://localhost:3000");
});