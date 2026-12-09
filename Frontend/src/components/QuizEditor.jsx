import { useEffect, useRef, useState } from 'react';

const blankQuestion = () => ({ text: '', options: ['', '', '', ''], correctIndex: -1 });
const field = 'brand-input mt-2 w-full px-3 py-2 text-sm';
const secondary = 'rounded-[5px] border border-[var(--border)] px-3 py-2 text-sm font-bold text-[var(--heading)] hover:bg-[var(--surface)] disabled:opacity-40';

export default function QuizEditor({ quiz, onSave, onClose }) {
  const dialog = useRef(null);
  const [title, setTitle] = useState(quiz.title);
  const [questions, setQuestions] = useState(quiz.questions?.length ? quiz.questions : [blankQuestion()]);
  const [error, setError] = useState('');
  useEffect(() => { const element = dialog.current; element.showModal(); return () => element.close(); }, []);
  const change = (index, updates) => setQuestions(current => current.map((question, i) => i === index ? { ...question, ...updates } : question));
  function save(event) {
    event.preventDefault();
    if (!title.trim()) return setError('Quiz title is required.');
    for (const [index, question] of questions.entries()) {
      if (!question.text.trim()) return setError(`Enter question ${index + 1}.`);
      const options = question.options.map(option => option.trim());
      if (options.some(option => !option) || new Set(options.map(option => option.toLowerCase())).size !== options.length) return setError(`Question ${index + 1} needs distinct, nonempty options.`);
      if (question.correctIndex < 0 || question.correctIndex >= options.length) return setError(`Select the correct answer for question ${index + 1}.`);
    }
    onSave({ ...quiz, type: 'quiz', title: title.trim(), questions: questions.map(question => ({ ...question, text: question.text.trim(), options: question.options.map(option => option.trim()) })) });
  }
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} aria-labelledby="quiz-editor-title" className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-0 text-[var(--body)] backdrop:bg-black/50">
    <form onSubmit={save} className="flex max-h-[90dvh] flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-[var(--border)] p-5"><div><h2 id="quiz-editor-title" className="text-2xl font-bold text-[var(--heading)]">Quiz questions</h2><p className="mt-1 text-sm text-[var(--muted)]">Choose one correct answer per question.</p></div><button type="button" aria-label="Close quiz editor" onClick={onClose} className={secondary}>×</button></header>
      <div className="space-y-5 overflow-y-auto p-5">
        {error && <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
        <label className="block font-bold text-[var(--heading)]">Quiz title<input autoFocus required maxLength={220} value={title} onChange={event => setTitle(event.target.value)} className={field} /></label>
        {questions.map((question, index) => <fieldset key={index} className="rounded-lg border border-[var(--border)] p-4"><legend className="px-2 font-bold text-[var(--heading)]">Question {index + 1}</legend>
          <label className="block text-sm font-bold">Question text<textarea required maxLength={2000} rows={2} value={question.text} onChange={event => change(index, { text: event.target.value })} className={field} /></label>
          <p className="mt-4 text-xs text-[var(--muted)]">Select the circle beside the correct option.</p>
          <div className="mt-3 space-y-3">{question.options.map((option, optionIndex) => <div key={optionIndex} className="flex items-center gap-3"><input type="radio" name={'correct-' + index} aria-label={`Question ${index + 1}: option ${optionIndex + 1} is correct`} checked={question.correctIndex === optionIndex} onChange={() => change(index, {correctIndex: optionIndex})} /><label className="flex-1 text-xs text-[var(--muted)]">Option {optionIndex + 1}<input required maxLength={500} value={option} onChange={event => change(index, { options: question.options.map((value, i) => i === optionIndex ? event.target.value : value) })} className={field} /></label><button type="button" disabled={question.options.length <= 2} aria-label={`Remove option ${optionIndex + 1} from question ${index + 1}`} onClick={() => change(index, {options: question.options.filter((_, i) => i !== optionIndex), correctIndex: question.correctIndex === optionIndex ? -1 : question.correctIndex > optionIndex ? question.correctIndex - 1 : question.correctIndex})} className={secondary}>×</button></div>)}</div>
          <div className="mt-4 flex flex-wrap justify-between gap-3"><button type="button" disabled={question.options.length >= 6} onClick={() => change(index, {options:[...question.options, '']})} className={secondary}>+ Option</button><button type="button" disabled={questions.length <= 1} onClick={() => setQuestions(current => current.filter((_, i) => i !== index))} className={secondary}>Remove question</button></div>
        </fieldset>)}
        <button type="button" disabled={questions.length >= 100} onClick={() => setQuestions(current => [...current, blankQuestion()])} className={secondary}>+ Add Question</button>
      </div>
      <footer className="flex items-center justify-between gap-3 border-t border-[var(--border)] p-5"><span className="text-sm text-[var(--muted)]">{questions.length} questions</span><div className="flex gap-3"><button type="button" onClick={onClose} className={secondary}>Cancel</button><button type="submit" className="rounded-[5px] bg-[var(--primary-button-bg)] px-5 py-2 text-sm font-bold text-white hover:bg-[var(--solid-hover-bg)]">Save Quiz</button></div></footer>
    </form>
  </dialog>;
}
