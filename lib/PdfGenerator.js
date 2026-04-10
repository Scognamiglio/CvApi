const puppeteer = require('puppeteer');

async function generateModernPDF(data) {
    const browser = await puppeteer.launch({ headless: "new" });
    const page = await browser.newPage();

    // Template HTML avec CSS intégré
    const htmlContent = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
        <meta charset="UTF-8">
        <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.5; color: #333; margin: 0; padding: 40px; }
            .header { border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
            .name { font-size: 28px; font-weight: bold; color: #1e40af; text-transform: uppercase; margin: 0; }
            .contact { color: #666; font-size: 14px; margin-top: 5px; }
            .summary { font-style: italic; margin-top: 15px; color: #444; }
            
            .section-title { font-size: 18px; font-weight: bold; color: #1e40af; text-transform: uppercase; 
                              border-bottom: 1px solid #dee2e6; margin-top: 25px; margin-bottom: 15px; }
            
            .item { margin-bottom: 20px; }
            .item-header { display: flex; justify-content: space-between; font-weight: bold; }
            .company { color: #2563eb; }
            .desc { margin-top: 8px; text-align: justify; font-size: 14px; color: #374151; }
            
            .skills-list { display: flex; flex-wrap: wrap; gap: 10px; list-style: none; padding: 0; }
            .skill-badge { background: #eff6ff; color: #1e40af; padding: 4px 12px; border-radius: 15px; font-size: 13px; border: 1px solid #bfdbfe; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1 class="name">${data.profile.name || 'Candidat'}</h1>
            <div class="contact">${data.profile.email} | ${data.profile.phone}</div>
            <p class="summary">${data.profile.summary}</p>
        </div>

        <div class="section-title">Expériences Professionnelles</div>
        ${data.experiences.map(exp => `
            <div class="item">
                <div class="item-header">
                    <span>${exp.title}</span>
                    <span class="company">${exp.company}</span>
                </div>
                <div style="font-size: 12px; color: #6b7280;">${exp.period}</div>
                <div class="desc">${exp.description}</div>
            </div>
        `).join('')}

        <div class="section-title">Compétences</div>
        <div class="skills-list">
            ${data.skills.map(skill => `<span class="skill-badge">${skill}</span>`).join('')}
        </div>

        <div class="section-title">Formation</div>
        ${data.education.map(edu => `
            <div class="item">
                <div class="item-header">
                    <span>${edu.degree}</span>
                    <span>${edu.year}</span>
                </div>
                <div class="company">${edu.school}</div>
            </div>
        `).join('')}
    </body>
    </html>
    `;

    await page.setContent(htmlContent);
    
    // Génération du Buffer PDF
    const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
    });

    await browser.close();
    return pdfBuffer;
}

module.exports = generateModernPDF;