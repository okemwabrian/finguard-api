import usePublicSiteSettings from '../../hooks/usePublicSiteSettings';

export default function PublicMarquee() {
  const { data } = usePublicSiteSettings();
  const cards = data.marqueeCards || [];

  if (!cards.length) return null;

  return (
    <section className="public-marquee-section py-8 sm:py-12" aria-label={`${data.companyName} stories`}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Built around people</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Support for the goals that matter</h2>
        </div>
        <div className="public-marquee-scene">
          <div className="public-marquee-track">
            {[0, 1].map((group) => (
              <div className="public-marquee-group" key={group} aria-hidden={group === 1}>
                {cards.map((card, index) => (
                  <article className="public-marquee-card" key={`${group}-${card.id || index}`}>
                    <img src={card.imageUrl} alt="" loading="lazy" decoding="async" />
                    <div className="public-marquee-caption">
                      <h3>{card.title}</h3>
                      {card.subtitle && <p>{card.subtitle}</p>}
                    </div>
                  </article>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
