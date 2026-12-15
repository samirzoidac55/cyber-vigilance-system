import axios from 'axios';
import config from '../config/config.js';

// Rule-based fallback responses by severity
const RULE_BASED_ANALYSIS = {
  CRITICAL: {
    explanation:
      'Cette alerte indique une menace de sécurité critique nécessitant une intervention immédiate.',
    recommendations: [
      'Isoler immédiatement le système concerné du réseau',
      "Lancer une analyse forensique complète",
      "Notifier le RSSI et l'équipe de direction",
    ],
    investigationQuestions: [
      "L'utilisateur était-il présent lors de l'incident ?",
      "D'autres systèmes montrent-ils des comportements similaires ?",
      'Les sauvegardes sont-elles intactes et non compromises ?',
    ],
  },
  HIGH: {
    explanation:
      'Cette alerte représente une menace sérieuse qui doit être traitée rapidement.',
    recommendations: [
      'Examiner les logs système des dernières 24 heures',
      "Vérifier l'intégrité des comptes utilisateurs concernés",
      'Mettre à jour les règles de pare-feu si nécessaire',
    ],
    investigationQuestions: [
      'Quand ce comportement a-t-il commencé ?',
      'Des changements récents ont-ils été effectués sur ce système ?',
      "Y a-t-il des alertes corrélées sur d'autres actifs ?",
    ],
  },
  MEDIUM: {
    explanation:
      "Cette alerte nécessite une investigation dans les prochaines heures.",
    recommendations: [
      'Analyser les logs réseau associés',
      "Vérifier les politiques d'accès",
      'Documenter les findings pour le rapport SOC',
    ],
    investigationQuestions: [
      "Ce comportement est-il habituel pour cet utilisateur ?",
      "L'IP source est-elle dans les listes de réputation ?",
      'Existe-t-il un ticket de changement associé ?',
    ],
  },
  LOW: {
    explanation: 'Cette alerte est de faible priorité mais mérite documentation.',
    recommendations: [
      "Logger l'événement dans le SIEM",
      'Surveiller les événements similaires',
      'Mettre à jour la baseline de comportement normal',
    ],
    investigationQuestions: [
      "Est-ce un événement récurrent ?",
      "L'alerte est-elle liée à une maintenance planifiée ?",
      'Faut-il ajuster les règles de détection ?',
    ],
  },
  INFORMATIONAL: {
    explanation: 'Événement informatif enregistré pour audit et conformité.',
    recommendations: [
      'Archiver l\'événement pour conformité réglementaire',
      'Inclure dans le rapport hebdomadaire',
      'Revoir les politiques de logging si nécessaire',
    ],
    investigationQuestions: [
      'Cet événement correspond-il à une activité planifiée ?',
      "Est-il nécessaire d'affiner les règles de détection ?",
      'Doit-il être inclus dans le rapport de conformité ?',
    ],
  },
};

// Extra context per category appended to the explanation
const CATEGORY_SUPPLEMENTS = {
  Malware: 'Vérifier la présence de fichiers suspects et lancer un scan antivirus complet.',
  Phishing: "Analyser les en-têtes email et vérifier les liens cliqués par l'utilisateur.",
  Intrusion:
    "Examiner les tentatives d'accès et vérifier l'intégrité des comptes privilégiés.",
  DDoS: 'Analyser le volume de trafic et activer les règles de rate-limiting.',
  Ransomware: 'Isoler immédiatement, ne pas payer la rançon, restaurer depuis backup.',
  'Insider Threat':
    "Vérifier les accès aux données sensibles et analyser les activités récentes.",
  'Data Exfiltration':
    "Identifier les données concernées et bloquer les canaux d'exfiltration.",
  Vulnerability: 'Appliquer les patches disponibles et vérifier les systèmes exposés.',
};

// Pure rule-based analysis when Ollama is unavailable
const ruleBasedAnalysis = (alert) => {
  const base = RULE_BASED_ANALYSIS[alert.severity] || RULE_BASED_ANALYSIS.MEDIUM;
  const categoryNote = CATEGORY_SUPPLEMENTS[alert.category] || '';

  return {
    explanation: `${base.explanation} ${categoryNote}`.trim(),
    suggestedSeverity: alert.severity,
    recommendations: base.recommendations,
    investigationQuestions: base.investigationQuestions,
    confidence: 65,
    source: 'rule_based',
    generatedAt: new Date().toISOString(),
  };
};

// Analyze an alert using Ollama (LLM) with rule-based fallback
export const analyzeAlert = async (alert) => {
  try {
    const prompt = `Tu es un analyste SOC expert. Analyse cette alerte de sécurité et réponds en JSON valide uniquement.

Alerte:
- Titre: ${alert.title}
- Description: ${alert.description}
- Catégorie: ${alert.category}
- Sévérité actuelle: ${alert.severity}
- IP source: ${alert.sourceIp || 'N/A'}
- Hostname: ${alert.hostname || 'N/A'}
- Utilisateur: ${alert.username || 'N/A'}

Réponds avec exactement ce format JSON:
{
  "explanation": "explication en français en 2-3 phrases",
  "suggestedSeverity": "CRITICAL|HIGH|MEDIUM|LOW|INFORMATIONAL",
  "recommendations": ["recommandation 1", "recommandation 2", "recommandation 3"],
  "investigationQuestions": ["question 1", "question 2", "question 3"],
  "confidence": 85,
  "source": "ollama"
}`;

    const response = await axios.post(
      `${config.ollamaUrl}/api/generate`,
      {
        model: config.ollamaModel,
        prompt,
        stream: false,
        format: 'json',
      },
      { timeout: 15000 }
    );

    const result = JSON.parse(response.data.response);
    result.generatedAt = new Date().toISOString();
    return result;
  } catch (err) {
    console.log('Ollama unavailable, using rule-based analysis:', err.message);
    return ruleBasedAnalysis(alert);
  }
};
