import type {
  AssessmentAnswer,
  AssessmentDimension,
  MindsetCategory,
  MindsetCategoryCode,
  AssessmentScore,
} from "@/types/assessment";

type ScoreQuestion = {
  id: string;
  dimension_id: string;
  is_reverse: boolean;
};

function roundScore(value: number) {
  return Math.round(value * 100) / 100;
}

export function getAssessmentLevel(score: number | null) {
  return getMindsetCategory({
    totalScore: score,
    maxScore: 5,
    answered: score === null ? 0 : 1,
    total: 1,
  }).label;
}

export function normalizeQuestionScore(score: number, isReverse: boolean) {
  return isReverse ? 6 - score : score;
}

function rescaleToFive({
  score,
  scaleMin,
  scaleMax,
}: {
  score: number;
  scaleMin: number;
  scaleMax: number;
}) {
  if (scaleMax === scaleMin) return score;

  return 1 + ((score - scaleMin) / (scaleMax - scaleMin)) * 4;
}

const MINDSET_CATEGORIES: Record<MindsetCategoryCode, MindsetCategory> = {
  G: {
    code: "G",
    label: "G",
    name: "Growth Mindset",
    description:
      "Percaya bahwa kompetensi dapat terus dikembangkan melalui belajar, refleksi, kolaborasi, dan pengalaman.",
    intervention_required: false,
    recommendation:
      "Pertahankan pola pikir bertumbuh dan libatkan sebagai penggerak praktik baik.",
  },
  GF: {
    code: "GF",
    label: "GF",
    name: "Growth Fixed Mindset",
    description:
      "Cenderung bertumbuh, tetapi pada situasi tertentu masih menunjukkan pola pikir tetap.",
    intervention_required: true,
    recommendation:
      "Perlu supervisi ringan dan coaching terarah pada situasi pemicu pola pikir tetap.",
  },
  FG: {
    code: "FG",
    label: "FG",
    name: "Fixed Growth Mindset",
    description:
      "Mulai memiliki kesadaran berkembang, tetapi masih sering bergantung pada keyakinan kemampuan sebagai bakat bawaan.",
    intervention_required: true,
    recommendation:
      "Prioritaskan coaching, refleksi terbimbing, dan tindak lanjut bertahap.",
  },
  F: {
    code: "F",
    label: "F",
    name: "Fixed Mindset",
    description:
      "Cenderung percaya bahwa kemampuan sulit diubah, menghindari tantangan, kurang terbuka terhadap kritik, dan takut melakukan kesalahan.",
    intervention_required: true,
    recommendation:
      "Perlu supervisi, coaching intensif, dan rencana tindak lanjut yang dipantau kepala sekolah.",
  },
  INCOMPLETE: {
    code: "INCOMPLETE",
    label: "Belum Lengkap",
    name: "Belum Lengkap",
    description: "Kategori belum dapat ditentukan karena jawaban belum lengkap.",
    intervention_required: false,
    recommendation: "Lengkapi seluruh butir instrumen terlebih dahulu.",
  },
};

function getMindsetCategory({
  totalScore,
  maxScore,
  answered,
  total,
}: {
  totalScore: number | null;
  maxScore: number;
  answered: number;
  total: number;
}) {
  if (totalScore === null || answered < total || maxScore === 0) {
    return MINDSET_CATEGORIES.INCOMPLETE;
  }

  if (totalScore <= maxScore * (20 / 60)) {
    return MINDSET_CATEGORIES.F;
  }

  if (totalScore <= maxScore * (33 / 60)) {
    return MINDSET_CATEGORIES.FG;
  }

  if (totalScore <= maxScore * (44 / 60)) {
    return MINDSET_CATEGORIES.GF;
  }

  return MINDSET_CATEGORIES.G;
}

export function calculateAssessmentScore({
  dimensions,
  questions,
  answers,
  scaleMin = 1,
  scaleMax = 5,
}: {
  dimensions: AssessmentDimension[];
  questions: ScoreQuestion[];
  answers: AssessmentAnswer[];
  scaleMin?: number;
  scaleMax?: number;
}): AssessmentScore {
  const answerMap = new Map(
    answers.map((answer) => [answer.question_id, answer.score])
  );
  const normalizedScores: number[] = [];
  const rawScores: number[] = [];
  const maxQuestionScore = Math.max(0, scaleMax - scaleMin);

  const dimensionScores = dimensions.map((dimension) => {
    const dimensionQuestions = questions.filter(
      (question) => question.dimension_id === dimension.id
    );
    const scores = dimensionQuestions
      .map((question) => {
        const score = answerMap.get(question.id);

        if (score === undefined) return null;

        const orientedScore = question.is_reverse
          ? scaleMin + scaleMax - score
          : score;
        const rawScore = orientedScore - scaleMin;

        rawScores.push(rawScore);

        return rescaleToFive({
          score: orientedScore,
          scaleMin,
          scaleMax,
        });
      })
      .filter((score): score is number => score !== null);

    normalizedScores.push(...scores);

    return {
      dimension_id: dimension.id,
      dimension_code: dimension.code,
      dimension_name: dimension.name,
      score:
        scores.length === 0
          ? null
          : roundScore(
              scores.reduce((total, score) => total + score, 0) /
                scores.length
            ),
      answered: scores.length,
      total: dimensionQuestions.length,
    };
  });

  const totalScore =
    rawScores.length === 0
      ? null
      : roundScore(rawScores.reduce((total, score) => total + score, 0));
  const maxScore = questions.length * maxQuestionScore;
  const category = getMindsetCategory({
    totalScore,
    maxScore,
    answered: rawScores.length,
    total: questions.length,
  });
  const overallScore =
    normalizedScores.length === 0
      ? null
      : roundScore(
          normalizedScores.reduce((total, score) => total + score, 0) /
            normalizedScores.length
        );

  return {
    overall_score: overallScore,
    total_score: totalScore,
    max_score: maxScore,
    percentage:
      totalScore === null || maxScore === 0
        ? null
        : roundScore((totalScore / maxScore) * 100),
    level: category.label,
    category,
    answered: normalizedScores.length,
    total: questions.length,
    dimension_scores: dimensionScores,
  };
}
