import { useState } from 'react';
import AboutSection from './AboutSection.jsx';

const programs = [
  {
    title: '1 Year Diploma',
    description: 'Build essential skills in patient care, hygiene, and medical support. The diploma combines theory with hands-on training to prepare learners for entry-level healthcare roles or further study.',
    courses: [
      ['Nursing', ['Basic nursing skills', 'Medical parasitology', 'Communicable diseases', 'Biostatistics', 'Surgical nursing', 'Pharmacology']],
      ['Midwifery', ['Introduction to midwifery', 'Neonatal care', 'Maternal health problems', 'Fundamentals of midwifery', 'English for nursing and midwifery']],
      ['Nutrition', ['General nutrients', 'Nutritional deficiency', 'Moderate acute malnutrition (MAM)', 'Infant and young child feeding (IYCF)', 'Causes of malnutrition']],
      ['Pharmacology', ['Pharmacodynamics', 'Pharmacotherapeutics', 'Drug absorption', 'Drug distribution', 'Metabolism', 'Excretion']],
    ],
  },
  {
    title: '6 Months Certified',
    description: 'Combine theory and hands-on practice in an intensive six-month program. Successful participants earn a certificate and build practical skills for work in their chosen field.',
    courses: [
      ['Hospital Management', 'Study hospital operations, leadership, staff management, and patient care coordination to improve healthcare delivery.'],
      ['First Aid', 'Practice CPR, wound care, and emergency response so you can act quickly and safely when someone needs help.'],
      ['Pharmacology', 'Learn about drug uses, effects, and interactions, with an emphasis on safe medication practices, dosage calculations, and patient counseling.'],
      ['Community Health Workers', 'Build skills in health education, disease prevention, and basic care to connect communities with essential health services.'],
      ['Assistant Nursing', 'Practice patient care, hygiene, and vital signs monitoring while developing the teamwork needed to support nurses.'],
      ['Emergency Nutrition', 'Learn nutritional assessment, therapeutic feeding, and emergency food distribution for vulnerable groups during crises.'],
    ],
  },
];

const instructors = [
  ['Ahmed Burhan Maxamed', 'Instructor', 'B.Sc. in Public Health'],
  ['Madar Duran Ahmed', 'Instructor Secretary', 'B.Sc. in General Nursing'],
  ['Nuur Hussein Sheikh Doon', 'CEO and Co-Founder', 'B.Sc. in General Nursing and B.Sc. in Accounting and Finance'],
];

const library = [
  ['Food and Nutrition Course', 'Build a foundation in nutrition science for students in health sciences and related fields.'],
  ['Emergency Action Plan', 'Develop the knowledge, strategic thinking, and practical skills needed to plan for emergencies.', 'Free'],
];

const sectionClass = 'mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:px-10 lg:py-24';
const titleClass = 'font-heading text-3xl font-bold tracking-tight text-[var(--heading)] sm:text-4xl';
const cardClass = 'rounded-2xl border border-[var(--border)] bg-[var(--surface-raised)] p-6';

const courseIcons = {
  Nursing: <><path d="M3 12h4l3-7 4 14 3-7h4" /></>,
  Midwifery: <><circle cx="12" cy="7" r="3" /><path d="M6 21v-5a6 6 0 0 1 12 0v5" /><circle cx="12" cy="16" r="2" /></>,
  Nutrition: <><path d="M12 7c-9-5-11 6-6 12 2 3 4 1 6 1s4 2 6-1c5-6 3-17-6-12Z" /><path d="M12 7c0-4 2-5 5-5 0 3-2 5-5 5Z" /></>,
  Pharmacology: <><path d="m8 4-4 4a6 6 0 0 0 8 8l4-4a6 6 0 0 0-8-8Z" /><path d="m6 6 8 8" /></>,
  'Hospital Management': <><path d="M4 21V5h16v16M9 21v-4h6v4M9 9h6M12 6v6" /></>,
  'First Aid': <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V3h8v4M9 14h6M12 11v6" /></>,
  'Community Health Workers': <><circle cx="12" cy="6" r="3" /><path d="M6 21v-4a6 6 0 0 1 12 0v4M3 9v6M0 12h6" /></>,
  'Assistant Nursing': <><path d="M6 3v6a6 6 0 0 0 12 0V3M4 3h4M16 3h4M12 15v3a3 3 0 0 0 6 0" /><circle cx="18" cy="16" r="2" /></>,
  'Emergency Nutrition': <><path d="M12 3C9 8 5 12 5 16a7 7 0 0 0 14 0c0-4-4-8-7-13Z" /><path d="M9 15h6M12 12v6" /></>,
};

export default function HomeSections() {
  const [selectedProgram, setSelectedProgram] = useState(0);
  const program = programs[selectedProgram];

  return (
    <>
      <AboutSection />

      <section id="courses" aria-labelledby="programs-heading" className="scroll-mt-24 bg-[var(--surface)]">
        <div className={sectionClass}>
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.2em] text-[var(--accent-text)]">Find your path</p>
              <h2 id="programs-heading" className={titleClass}>Health science programs</h2>
            </div>
            <p className="max-w-2xl leading-7 text-[var(--muted)]">{program.description}</p>
          </div>
            <div role="group" aria-label="Program duration" className="mt-8 flex flex-wrap gap-2 border-b border-[var(--border)] pb-5">
              {programs.map(({ title }, index) => (
                <button
                  key={title}
                  type="button"
                  aria-pressed={selectedProgram === index}
                  aria-controls="home-program-details"
                  onClick={() => setSelectedProgram(index)}
                  className="cursor-pointer rounded-[8px] border border-[var(--border)] bg-[var(--surface-raised)] px-5 py-3 text-sm font-bold text-[var(--heading)] transition-colors hover:border-[var(--heading)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--heading)] aria-pressed:border-[var(--heading)] aria-pressed:bg-[var(--heading)] aria-pressed:text-[var(--background)]"
                >
                  {title}
                </button>
              ))}
            </div>
          <div id="home-program-details" className={'mt-6 grid gap-4 sm:grid-cols-2 ' + (selectedProgram === 1 ? 'lg:grid-cols-3' : 'lg:grid-cols-4')}>
            {program.courses.map(([name, content], index) => (
              <article key={name} className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-5 shadow-[0_4px_16px_rgb(0_0_0_/_0.03)]">
                <div className="mb-5 flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-xl bg-[var(--surface)] text-[var(--heading)]">
                    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{courseIcons[name]}</svg>
                  </span>
                  <span aria-hidden="true" className="text-xs font-bold tracking-widest text-[var(--muted)]">{String(index + 1).padStart(2, '0')}</span>
                </div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.15em] text-[var(--accent-text)]">{program.title}</p>
                <h3 className="font-heading text-lg font-bold text-[var(--heading)]">{name}</h3>
                {Array.isArray(content) ? (
                  <ul className="mt-5 space-y-3 border-t border-[var(--border)] pt-4 text-sm leading-6 text-[var(--muted)]">
                    {content.map((topic) => <li key={topic} className="flex items-start gap-2"><span aria-hidden="true" className="text-[var(--accent-text)]">✓</span><span>{topic}</span></li>)}
                  </ul>
                ) : (
                  <p className="mt-5 border-t border-[var(--border)] pt-4 text-sm leading-6 text-[var(--muted)]">{content}</p>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section aria-labelledby="instructors-heading" className={sectionClass}>
        <h2 id="instructors-heading" className={titleClass}>Lead instructors</h2>
        <p className="mt-4 max-w-2xl leading-7 text-[var(--muted)]">Our instructors guide students through theory and clinical practice, helping them build skills and confidence for healthcare work.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {instructors.map(([name, role, qualification]) => (
            <article key={name} className={cardClass}>
              <p className="text-sm font-bold text-[var(--accent-text)]">{role}</p>
              <h3 className="mt-2 font-heading text-lg font-bold text-[var(--heading)]">{name}</h3>
              <p className="mt-2 text-[var(--muted)]">{qualification}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="library-heading" className="bg-[var(--surface)]">
        <div className={sectionClass + ' grid gap-8 lg:grid-cols-[1fr_2fr]'}>
          <h2 id="library-heading" className={titleClass}>halsan Academy Course Library</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {library.map(([name, description, price]) => (
              <article key={name} className={cardClass}>
                <h3 className="font-heading text-xl font-bold text-[var(--heading)]">{name}</h3>
                <p className="mt-3 leading-7 text-[var(--muted)]">{description}</p>
                {price && <p className="mt-4 text-sm font-bold text-[var(--accent-text)]">{price}</p>}
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
