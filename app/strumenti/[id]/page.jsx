import Link from 'next/link';
import { notFound } from 'next/navigation';
import AffiliateBox from '@/components/AffiliateBox';
import HealthTool from '@/components/HealthTool';
import JsonLd from '@/components/JsonLd';
import RelatedSection from '@/components/RelatedSection';
import { getAffiliateProducts } from '@/lib/affiliate';
import { SITE_URL } from '@/lib/constants';
import { getCatalog } from '@/lib/related';
import { TOOLS, toolById } from '@/lib/toolsCatalog';

export const revalidate = 86400;
export const dynamicParams = false;
export function generateStaticParams() {
  return TOOLS.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }) {
  const tool = toolById((await params).id);
  if (!tool) return {};
  const url = `/strumenti/${tool.id}`;
  return {
    title: `${tool.title} | WikiFarma`,
    description: tool.description,
    alternates: { canonical: url },
    openGraph: { title: tool.title, description: tool.description, url, type: 'website', siteName: 'WikiFarma', locale: 'it_IT' },
  };
}

export default async function ToolPage({ params }) {
  const tool = toolById((await params).id);
  if (!tool) notFound();
  const related = (await getCatalog()).filter((p) => p.category !== 'Farmaco' && tool.related.test(p.title)).slice(0, 4);
  const affiliate = tool.product ? getAffiliateProducts({ title: tool.product, content: '', category: 'Benessere' }, 2) : { items: [] };

  return (
    <div className="tool-page">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: tool.name,
          description: tool.description,
          url: `${SITE_URL}/strumenti/${tool.id}`,
          applicationCategory: 'HealthApplication',
          operatingSystem: 'Web',
          inLanguage: 'it',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
        }}
      />
      <nav className="breadcrumb" aria-label="Percorso">
        <Link href="/">Home</Link>
        <span aria-hidden="true">›</span>
        <Link href="/strumenti">Calcolatori</Link>
      </nav>
      <h1 className="article-title">{tool.name}</h1>
      <p className="tool-intro">{tool.intro}</p>
      <HealthTool id={tool.id} />
      <div className="article-content">
        {tool.faq.map(([q, a]) => (
          <section key={q}>
            <h2>{q}</h2>
            <p>{a}</p>
          </section>
        ))}
        <p className="tool-source">Riferimento: {tool.source}</p>
      </div>
      <p className="disclaimer-box">Il risultato è una stima generale e non sostituisce il parere del medico.</p>
      <AffiliateBox items={affiliate.items} theme={affiliate.theme} slug={`strumenti/${tool.id}`} />
      <RelatedSection heading="Per approfondire" items={related} />
      <section className="related-articles">
        <h2>Altri calcolatori</h2>
        <div className="tool-grid">
          {TOOLS.filter((t) => t.id !== tool.id).slice(0, 4).map((t) => (
            <Link key={t.id} href={`/strumenti/${t.id}`} className="tool-card" prefetch={false}>
              <span aria-hidden="true">{t.icon}</span>
              <b>{t.name}</b>
              <small>{t.short}</small>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
