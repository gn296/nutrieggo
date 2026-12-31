import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse, useLocation } from 'react-router'
import { languageOf } from './config/languages.js'
import './styles/app.css'

export function Layout({ children }) {
  const lang = languageOf(useLocation().pathname)
  return (
    <html lang={lang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#FFC42E" />
        <link rel="icon" href="/favicon.png" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function Root() {
  return <Outlet />
}

export function ErrorBoundary({ error }) {
  const missing = isRouteErrorResponse(error) && error.status === 404
  return (
    <main className="wrap py-24">
      <h1 className="page-title">{missing ? 'Page not found' : 'Something went wrong'}</h1>
      <p className="mt-4">{missing ? 'हे पान सापडले नाही.' : 'काहीतरी चूक झाली. कृपया पुन्हा प्रयत्न करा.'}</p>
      <p className="mt-6"><a className="text-link" href="/">Home / मुख्यपृष्ठ</a></p>
    </main>
  )
}
