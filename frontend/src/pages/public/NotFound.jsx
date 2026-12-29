import { Link } from 'react-router'
import PageIntro from '../../components/shared/PageIntro.jsx'
import { useLanguage } from '../../hooks/useLanguage.js'
import { pageMeta } from '../../utils/meta.js'

export const meta = ({ location }) => pageMeta({ location, title: 'notFound.title', description: 'notFound.text' })

export default function NotFound() {
  const { t, to } = useLanguage()
  return (
    <PageIntro title={t('notFound.title')} text={t('notFound.text')}>
      <div className="mt-6 flex flex-wrap items-center gap-6 pb-16">
        <Link className="button" to={to('/products')}>{t('action.products')}</Link><Link className="text-link tap" to={to('/contact')}>{t('contact.title')}</Link>
      </div>
    </PageIntro>
  )
}
