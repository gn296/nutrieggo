import { Link, useLoaderData } from 'react-router'
import RichText from '../../components/shared/RichText.jsx'
import ResponsiveImage from '../../components/shared/ResponsiveImage.jsx'
import { languageOf } from '../../config/languages.js'
import { translate, useLanguage } from '../../hooks/useLanguage.js'
import { content, orNotFound } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'
import { guideFacts, pathFacts } from '../../utils/structured.js'

export const loader = async ({ params }) => ({ post: orNotFound(content.posts.find((x) => x.slug === params.slug && x.post_type === 'training')) })
export const meta = ({ location, loaderData }) => loaderData ? pageMeta({ location, title: loaderData.post.title, description: loaderData.post.excerpt ?? loaderData.post.title, image: loaderData.post.cover,
  extra: [...guideFacts(loaderData.post, location.pathname), ...pathFacts([[translate(languageOf(location.pathname))('nav.training'), '/training'], [loaderData.post.title, `/training/${loaderData.post.slug}`]], location.pathname)] }) : []

export default function TrainingGuide() {
  const { post } = useLoaderData()
  const { t, p, to } = useLanguage()
  return (
    <article className="wrap grid gap-x-14 gap-y-8 py-10 lg:grid-cols-12 lg:py-16">
      <div className="lg:col-span-7">
        <Link className="text-link tap" to={to('/training')}>{t('training.back')}</Link>
        <h1 className="page-title mt-3">{p(post.title)}</h1>
        <p className="mt-4 max-w-prose text-lg">{p(post.excerpt)}</p>
        <p className="mt-4 font-medium text-amber">{post.reviewed_by ? `${post.reviewed_by}, ${post.reviewed_on}` : t('training.reviewPending')}</p>
        <div className="prose mt-8 max-w-prose">
          <RichText text={p(post.body)} />
        </div>
      </div>
      <div className="order-first lg:order-none lg:col-span-5">
        {post.cover && <ResponsiveImage image={post.cover} alt={p(post.cover.alt_text)} priority sizes="(min-width: 1024px) 38vw, 90vw" className="aspect-[3/2] object-cover lg:aspect-[4/5]" />}
      </div>
    </article>
  )
}
