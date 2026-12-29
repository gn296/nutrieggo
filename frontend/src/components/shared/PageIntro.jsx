export default function PageIntro({ title, text, children }) {
  return (
    <div className="wrap pt-10 pb-8 lg:pt-16 lg:pb-12">
      <h1 className="page-title max-w-3xl">{title}</h1>
      {text && <p className="mt-4 max-w-prose text-lg">{text}</p>}
      {children}
    </div>
  )
}
