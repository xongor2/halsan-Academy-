export function normalizeQuiz(questions) {
  const invalid = message => { throw Object.assign(new Error(message), { status: 400 }); };
  if (!Array.isArray(questions) || !questions.length || questions.length > 100) invalid('A quiz requires 1–100 questions.');
  return questions.map((question, index) => {
    const text = typeof question?.text === 'string' ? question.text.trim() : '';
    if (!text || text.length > 2000) invalid(`Question ${index + 1} needs text of up to 2,000 characters.`);
    if (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > 6) invalid(`Question ${index + 1} requires 2–6 options.`);
    const options = question.options.map(option => typeof option === 'string' ? option.trim() : '');
    if (options.some(option => !option || option.length > 500) || new Set(options.map(option => option.toLowerCase())).size !== options.length) invalid(`Question ${index + 1} requires distinct, nonempty options of up to 500 characters.`);
    if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= options.length) invalid(`Choose the correct answer for question ${index + 1}.`);
    return { text, options, correctIndex: question.correctIndex };
  });
}
