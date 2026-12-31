export default function PageIntro({ title, text, children }) {
  return (
    <div className="band mb-6 lg:mb-12"><div className="wrap py-7 lg:py-16">
      <h1 className="page-title max-w-3xl">{title}</h1>
      {text && <p className="mt-4 max-w-prose text-lg">{text}</p>}
      {children}
    </div></div>
  )
}
