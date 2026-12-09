import graduationPhoto from '../Images/sawiro/WhatsApp-Image-2023-01-31-at-15.34.31.jpg';
export default function AboutSection() {
  return (
      <section id="about" className="scroll-mt-24 border-y border-[var(--border)]">
        <div className={'mx-auto max-w-[1440px] px-4 py-16 sm:px-8 lg:px-10 lg:py-24' + ' grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-16'}>
          <img src={graduationPhoto} width={720} height={480} loading="lazy" alt="halsan Academy graduates in their graduation gowns" className="aspect-[3/2] w-full rounded-3xl object-cover" />
          <div>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-[var(--heading)] sm:text-4xl">Leading the way for a sustainable future</h2>
            <p className="mt-5 leading-7 text-[var(--muted)]">
              halsan Academy offers online courses you can explore, enroll in, and study at your own pace.
            </p>
            <div className="mt-6 border-l-4 border-[var(--accent-primary)] pl-5">
              <p className="font-heading text-4xl font-bold text-[var(--heading)]">100+</p>
              <p className="mt-1 text-sm text-[var(--muted)]">Graduates every year</p>
            </div>
          </div>
        </div>
      </section>
  );
}