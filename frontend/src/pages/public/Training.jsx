import { Link, useLoaderData } from 'react-router'
import PageIntro from '../../components/shared/PageIntro.jsx'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

export const loader = async () => ({
  page: content.pages.training, topics: content.pages.training.topics?.items ?? [],
  posts: content.posts.filter((x) => x.post_type === 'training').map(({ body, ...x }) => x),
})
export const meta = ({ location }) => pageMeta({ location, title: 'seo.training.title', description: 'seo.training.meta' })

export default function Training() {
  const { page, posts, topics } = useLoaderData()
  const { t, p, to } = useLanguage()
  return (
    <>
      <PageIntro title={t('training.title')} text={p(page.intro?.text)}>
        <Link className="button mt-6" to={to('/contact?type=training')}>{t('training.ask')}</Link>
      </PageIntro>
      {posts.length > 0 && (
        <section className="wrap pb-14 lg:pb-20" aria-labelledby="guides">
          <h2 id="guides" className="section-title">{t('training.guides')}</h2>
          <ul>
            {posts.map((x) => (
              <li key={x.slug} className="mt-6">
                <Link to={to(`/training/${x.slug}`)} className="group grid items-center gap-x-10 gap-y-4 lg:grid-cols-2">
                  {x.cover && <ResponsiveImage image={x.cover} alt={p(x.cover.alt_text)} priority sizes="(min-width: 1024px) 45vw, 90vw" className="aspect-[3/2] object-cover" />}
                  <span>
                    <span className="item-title block text-peacock underline-offset-4 group-hover:underline">{p(x.title)}</span>
                    <span className="mt-2 block max-w-prose">{p(x.excerpt)}</span>
                    {!x.reviewed_by && <span className="mt-3 block font-medium text-amber">{t('training.reviewPending')}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {topics.length > 0 && <section className="bg-mist" aria-labelledby="topics">
        <div className="wrap grid gap-x-12 gap-y-6 py-14 lg:grid-cols-12 lg:py-20">
          <h2 id="topics" className="section-title lg:col-span-4">{t('training.topics')}</h2>
          <ul className="gap-x-10 sm:columns-2 lg:col-span-8">
            {topics.map((x) => <li key={p(x)} className="break-inside-avoid border-t border-outline/40 py-3">{p(x)}</li>)}
          </ul>
        </div>
      </section>}
    </>
  )
}
