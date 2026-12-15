import PDFDocument from 'pdfkit';

// CVS brand colors
const CVS_COLORS = {
  primary: '#3B82F6',
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#22C55E',
  dark: '#080D16',
  text: '#1F2937',
  muted: '#6B7280',
};

// Severity → color mapping
const SEVERITY_COLORS = {
  CRITICAL: '#EF4444',
  HIGH: '#F97316',
  MEDIUM: '#F59E0B',
  LOW: '#3B82F6',
  INFORMATIONAL: '#6B7280',
};

// Add branded header to a PDF page
const addHeader = (doc, title, subtitle) => {
  doc
    .fillColor(CVS_COLORS.primary)
    .fontSize(20)
    .font('Helvetica-Bold')
    .text('CYBER VIGILANCE SYSTEM', 50, 50);

  doc
    .fillColor(CVS_COLORS.muted)
    .fontSize(10)
    .font('Helvetica')
    .text('Rapport de Sécurité — Généré automatiquement', 50, 76);

  doc
    .moveTo(50, 95)
    .lineTo(545, 95)
    .strokeColor(CVS_COLORS.primary)
    .lineWidth(2)
    .stroke();

  doc
    .fillColor(CVS_COLORS.text)
    .fontSize(16)
    .font('Helvetica-Bold')
    .text(title, 50, 110);

  if (subtitle) {
    doc
      .fillColor(CVS_COLORS.muted)
      .fontSize(10)
      .font('Helvetica')
      .text(subtitle, 50, 132);
  }

  doc.moveDown(2);
};

// Add a labeled value row in a report section
const addStatRow = (doc, label, value, color = CVS_COLORS.text) => {
  const y = doc.y;
  doc.fillColor(CVS_COLORS.muted).fontSize(10).font('Helvetica').text(label, 50, y);
  doc.fillColor(color).fontSize(10).font('Helvetica-Bold').text(String(value), 300, y);
  doc.moveDown(0.5);
};

// Generate a PDF report for a single incident
export const generateIncidentReport = (incident, comments = []) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const dateStr = new Date().toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    addHeader(doc, `Rapport d'Incident: ${incident.incidentRef}`, `Généré le ${dateStr}`);

    // Incident details section
    doc.fillColor(CVS_COLORS.text).fontSize(11).font('Helvetica-Bold').text("Détails de l'Incident", 50);
    doc.moveDown(0.5);

    addStatRow(doc, 'Référence', incident.incidentRef);
    addStatRow(doc, 'Titre', incident.title);
    addStatRow(doc, 'Sévérité', incident.severity, SEVERITY_COLORS[incident.severity] || CVS_COLORS.text);
    addStatRow(doc, 'Priorité', incident.priority);
    addStatRow(doc, 'Statut', incident.status);
    addStatRow(doc, 'Date de création', new Date(incident.createdAt).toLocaleDateString('fr-FR'));

    if (incident.resolvedAt) {
      addStatRow(doc, 'Date de résolution', new Date(incident.resolvedAt).toLocaleDateString('fr-FR'));
    }

    doc.moveDown(1);
    doc.fillColor(CVS_COLORS.text).fontSize(11).font('Helvetica-Bold').text('Description');
    doc.moveDown(0.3);
    doc
      .fillColor(CVS_COLORS.text)
      .fontSize(10)
      .font('Helvetica')
      .text(incident.description, { align: 'left' });

    if (incident.resolutionSummary) {
      doc.moveDown(1);
      doc.fillColor(CVS_COLORS.text).fontSize(11).font('Helvetica-Bold').text('Résumé de Résolution');
      doc.moveDown(0.3);
      doc
        .fillColor(CVS_COLORS.text)
        .fontSize(10)
        .font('Helvetica')
        .text(incident.resolutionSummary);
    }

    // Timeline section
    if (incident.timeline && incident.timeline.length > 0) {
      doc.addPage();
      doc
        .fillColor(CVS_COLORS.primary)
        .fontSize(13)
        .font('Helvetica-Bold')
        .text("Timeline de l'Incident", 50);
      doc.moveDown(0.5);

      incident.timeline.forEach((entry) => {
        const dateLabel = new Date(entry.timestamp).toLocaleDateString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        doc.fillColor(CVS_COLORS.muted).fontSize(9).text(dateLabel, 50);
        doc.fillColor(CVS_COLORS.text).fontSize(10).font('Helvetica-Bold').text(entry.action, 50);
        if (entry.notes) {
          doc.fillColor(CVS_COLORS.text).fontSize(9).font('Helvetica').text(entry.notes, 70);
        }
        doc.moveDown(0.5);
      });
    }

    // Comments section
    if (comments.length > 0) {
      doc.addPage();
      doc
        .fillColor(CVS_COLORS.primary)
        .fontSize(13)
        .font('Helvetica-Bold')
        .text("Commentaires d'Investigation", 50);
      doc.moveDown(0.5);

      comments.forEach((comment) => {
        doc
          .fillColor(CVS_COLORS.muted)
          .fontSize(9)
          .text(new Date(comment.createdAt).toLocaleDateString('fr-FR'));
        doc
          .fillColor(CVS_COLORS.primary)
          .fontSize(10)
          .font('Helvetica-Bold')
          .text(comment.authorName || 'Analyste');
        doc.fillColor(CVS_COLORS.text).fontSize(10).font('Helvetica').text(comment.content);
        doc.moveDown(0.7);
      });
    }

    // Confidential footer
    doc
      .fillColor(CVS_COLORS.muted)
      .fontSize(8)
      .text('Ce rapport est confidentiel — Cyber Vigilance System', 50, 760, { align: 'center' });

    doc.end();
  });
};

// Generate a daily SOC summary PDF
export const generateDailyReport = (stats, recentAlerts = []) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const dateStr = new Date().toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    addHeader(doc, 'Rapport SOC Quotidien', dateStr);

    doc.fillColor(CVS_COLORS.text).fontSize(12).font('Helvetica-Bold').text('Résumé Exécutif');
    doc.moveDown(0.5);

    addStatRow(doc, 'Total Alertes', stats.totalAlerts);
    addStatRow(doc, 'Alertes Critiques', stats.criticalAlerts, CVS_COLORS.danger);
    addStatRow(doc, 'Incidents Ouverts', stats.openIncidents, CVS_COLORS.warning);
    addStatRow(doc, 'Incidents Résolus', stats.resolvedIncidents, CVS_COLORS.success);
    addStatRow(
      doc,
      'Temps Moyen de Résolution',
      `${stats.avgResolutionTime || 0} minutes`
    );

    doc.moveDown(1);
    doc.fillColor(CVS_COLORS.text).fontSize(12).font('Helvetica-Bold').text('Alertes Récentes');
    doc.moveDown(0.5);

    recentAlerts.slice(0, 15).forEach((alert) => {
      const color = SEVERITY_COLORS[alert.severity] || CVS_COLORS.text;
      doc
        .fillColor(color)
        .fontSize(10)
        .font('Helvetica-Bold')
        .text(`[${alert.severity}] ${alert.title}`, 50);
      doc
        .fillColor(CVS_COLORS.muted)
        .fontSize(9)
        .font('Helvetica')
        .text(`${alert.category} — ${new Date(alert.createdAt).toLocaleDateString('fr-FR')}`, 50);
      doc.moveDown(0.3);
    });

    doc
      .fillColor(CVS_COLORS.muted)
      .fontSize(8)
      .text('Cyber Vigilance System — Rapport Quotidien', 50, 760, { align: 'center' });

    doc.end();
  });
};
