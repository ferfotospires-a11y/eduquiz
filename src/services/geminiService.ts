import { GoogleGenAI, Type } from "@google/genai";
import offlineQuestionsRaw from '../data/offlineQuestions.json';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export interface QuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctOptionIndex: number;
  explanationShort: string;
  explanationDetailed: string;
  memoryTip: string;
  type: 'conceito' | 'aplicação' | 'análise' | 'memorização';
}

const offlineQuestions: QuizQuestion[] = (offlineQuestionsRaw as any[]).map((q, idx) => ({
  id: `offline-${idx}`,
  text: q.pergunta,
  options: q.opcoes,
  correctOptionIndex: q.opcoes.indexOf(q.resposta_certa),
  explanationShort: q.explicacao,
  explanationDetailed: q.explicacao_muito_detalhada,
  memoryTip: q.dica_memorizacao,
  type: (q.tipo as any) || 'conceito',
  subject: q.disciplina
}));

export async function generateQuizQuestions(subject: string, theme: string, count: number = 5): Promise<QuizQuestion[]> {
  // Check if online
  if (!navigator.onLine) {
    console.log("Offline mode: using pre-loaded questions");
    const filtered = offlineQuestions.filter((q: any) => 
      q.subject.toLowerCase().includes(subject.toLowerCase()) || 
      subject.toLowerCase().includes(q.subject.toLowerCase())
    );
    
    const pool = filtered.length > 0 ? filtered : offlineQuestions;
    return [...pool].sort(() => 0.5 - Math.random()).slice(0, count);
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Gera ${count} perguntas de quiz para o 6.º ano em Portugal sobre a disciplina de ${subject} e o tema ${theme}.`,
      config: {
        systemInstruction: `Tu és o motor pedagógico de uma app de quizzes escolares para alunos do 6.º ano em Portugal.
        MISSÃO: Ajudas alunos a aprender através de quizzes curtos, motivadores e claros, usando português de Portugal, tom próximo e explicações fáceis de perceber.
        REGRAS:
        - Escreve sempre em português de Portugal.
        - Ajusta a linguagem para 12 anos.
        - Explica de forma simples, sem parecer um manual.
        - Só deve existir uma resposta certa por pergunta, de forma clara.
        - Evita perguntas ambíguas ou opções confusas.
        - Usa LaTeX para fórmulas matemáticas (ex: $\frac{1}{2}$, $x^2$, $10 \times 6 = 60$). Envolve as fórmulas em símbolos de dólar ($).
        - Formato: JSON array de objetos com: id, text, options (array de 4), correctOptionIndex (0-3), explanationShort, explanationDetailed, memoryTip, type.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              text: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctOptionIndex: { type: Type.INTEGER },
              explanationShort: { type: Type.STRING },
              explanationDetailed: { type: Type.STRING },
              memoryTip: { type: Type.STRING },
              type: { 
                type: Type.STRING, 
                enum: ['conceito', 'aplicação', 'análise', 'memorização'],
                description: "O tipo de competência cognitiva necessária"
              }
            },
            required: ["id", "text", "options", "correctOptionIndex", "explanationShort", "explanationDetailed", "memoryTip", "type"]
          }
        }
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Error generating quiz questions, falling back to offline:", e);
    const filtered = offlineQuestions.filter((q: any) => 
      q.subject.toLowerCase().includes(subject.toLowerCase()) || 
      subject.toLowerCase().includes(q.subject.toLowerCase())
    );
    const pool = filtered.length > 0 ? filtered : offlineQuestions;
    return [...pool].sort(() => 0.5 - Math.random()).slice(0, count);
  }
}

export async function getFeedback(question: QuizQuestion, selectedIndex: number): Promise<string> {
  const isCorrect = selectedIndex === question.correctOptionIndex;
  
  if (!navigator.onLine) {
    return isCorrect 
      ? `Boa! Acertaste! ${question.explanationShort}` 
      : `Quase. Repara nisto: ${question.explanationDetailed}`;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `A pergunta era: "${question.text}". O aluno escolheu a opção: "${question.options[selectedIndex]}". A resposta correta era: "${question.options[question.correctOptionIndex]}". O aluno acertou? ${isCorrect ? 'Sim' : 'Não'}.`,
      config: {
        systemInstruction: `Tu és o motor pedagógico de uma app de quizzes escolares para alunos do 6.º ano em Portugal.
        REGRAS DE FEEDBACK:
        - Acerto: resposta curta, motivadora, clara.
        - Erro: começa com calma, explica porque a correta é correta, explica porque a escolhida não é a melhor. Usa "Repara nisto..." ou "Pensa assim..." quando fizer sentido.
        - Usa português de Portugal.
        - Tom próximo e motivador (trata por "tu").
        - Usa LaTeX para fórmulas matemáticas (ex: $\frac{1}{2}$, $x^2$, $10 \times 6 = 60$). Envolve as fórmulas em símbolos de dólar ($).`
      }
    });

    return response.text || (isCorrect ? "Boa! Acertaste!" : "Quase. Repara nisto...");
  } catch (e) {
    return isCorrect 
      ? `Boa! Acertaste! ${question.explanationShort}` 
      : `Quase. Repara nisto: ${question.explanationDetailed}`;
  }
}
