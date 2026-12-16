import axios from 'axios';
import config from '../config/config.js';

// analyse via Ollama (LLM local), fallback simple si indisponible
export const analyzeAlert = async (alert) => {
  try {
    const prompt = `Tu es un analyste SOC. Analyse cette alerte et réponds en JSON.

Alerte: ${alert.title}
Description: ${alert.description}
Catégorie: ${alert.category} | Sévérité: ${alert.severity}
Hostname: ${alert.hostname || 'N/A'} | Utilisateur: ${alert.username || 'N/A'}

Format de réponse JSON:
{
  "explanation": "explication en 2-3 phrases",
  "suggestedSeverity": "CRITICAL|HIGH|MEDIUM|LOW",
  "recommendations": ["action 1", "action 2", "action 3"],
  "investigationQuestions": ["question 1", "question 2"],
  "source": "ollama"
}`;

    const res = await axios.post(`${config.ollamaUrl}/api/generate`, {
      model: config.ollamaModel,
      prompt,
      stream: false,
      format: 'json',
    }, { timeout: 15000 });

    return { ...JSON.parse(res.data.response), generatedAt: new Date().toISOString() };
  } catch (err) {
    console.log('Ollama non disponible, analyse par règles');
    return fallbackAnalysis(alert);
  }
};

const fallbackAnalysis = (alert) => {
  const isCritical = ['CRITICAL', 'HIGH'].includes(alert.severity);
  return {
    explanation: `Alerte ${alert.severity} détectée dans la catégorie ${alert.category}. ${isCritical ? 'Intervention rapide recommandée.' : 'À surveiller.'}`,
    suggestedSeverity: alert.severity,
    recommendations: [
      'Examiner les logs système associés à cet événement',
      isCritical ? 'Isoler le système concerné si nécessaire' : 'Documenter l\'événement dans le journal',
      'Vérifier si des alertes similaires ont été détectées récemment',
    ],
    investigationQuestions: [
      'Ce comportement est-il habituel sur ce système ?',
      'Des changements récents ont-ils été effectués ?',
    ],
    source: 'rule_based',
    generatedAt: new Date().toISOString(),
  };
};
