import { useLoaderData } from 'react-router'
import PageIntro from '../../components/shared/PageIntro.jsx'
import ToConfirm from '../../components/shared/ToConfirm.jsx'
import { plainPath } from '../../config/languages.js'
import { useLanguage } from '../../hooks/useLanguage.js'
import { content } from '../../services/content.js'
import { pageMeta } from '../../utils/meta.js'

export const loader = async ({ request }) => {
  const key = plainPath(new URL(request.url).pathname.replace(/\.data$/, '')).slice(1)
  return { page: { title: `nav.${key}`, sections: Object.values(content.pages[key]) }, draft: content.temporary }
}
export const meta = ({ location, loaderData }) => loaderData
  ? pageMeta({ location, title: loaderData.page.title, description: loaderData.page.sections[0]?.text ?? loaderData.page.title }) : []

export default function Policy() {
  const { page, draft } = useLoaderData()
  const { t, p } = useLanguage()
  return (
    <>
      <PageIntro title={t(page.title)}>{draft && <p className="mt-4 font-medium text-earth-dark">{t('policy.draft')}</p>}</PageIntro>
      <div className="wrap pb-14 lg:pb-24"><div className="prose max-w-prose">
        {page.sections.map((s) => <section key={p(s.title)}><h2 className="mb-2">{p(s.title)}</h2>{s.missing ? <ToConfirm>{p(s.text)}</ToConfirm> : <p>{p(s.text)}</p>}</section>)}
      </div></div>
    </>
  )
}
