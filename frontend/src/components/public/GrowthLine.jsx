import { Link } from 'react-router'
import { useLanguage } from '../../hooks/useLanguage.js'
import ResponsiveImage from '../shared/ResponsiveImage.jsx'

// Photos grow along the line, as the bird does.
const heights = ['lg:h-28', 'lg:h-36', 'lg:h-48', 'lg:h-60', 'lg:h-80']
const columns = 'lg:grid-cols-[1fr_1.1fr_1.35fr_1.6fr_2fr]'

const Stage = ({ to, ...rest }) => (to ? <Link to={to} {...rest} /> : <div {...rest} />)

export default function GrowthLine({ content }) {
  const { p, to } = useLanguage()
  return (
    <section className="wrap py-10 lg:py-24" aria-labelledby="growth">
      <h2 id="growth" className="section-title">{p(content.title)}</h2>
      <p className="mt-2 max-w-prose">{p(content.text)}</p>
      <div className="relative mt-5 lg:mt-4">
        <div className="growth-rule absolute inset-x-0 bottom-[7.5rem] hidden h-1.5 rounded-full bg-yolk lg:block" aria-hidden="true" />
        <ol className={`grid gap-3 lg:gap-6 lg:items-end ${columns}`}>
          {content.stages.map((stage, i) => (
            <li key={p(stage.label)}>
              <Stage to={stage.href && to(stage.href)} className="group grid grid-cols-[5rem_1fr] items-center gap-4 lg:block">
                <ResponsiveImage image={stage.image} alt="" sizes="(min-width: 1024px) 24vw, 7rem" className={`aspect-square object-cover lg:aspect-auto ${heights[i]}`} />
                <span className="block lg:h-30 lg:pt-6">
                  <span className="item-title block text-peacock underline-offset-4 group-hover:underline">{p(stage.label)}</span>
                  <span className="block text-stone">{p(stage.note)}</span>
                </span>
              </Stage>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
