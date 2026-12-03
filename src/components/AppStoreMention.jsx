// A slim, secondary mention of the iPhone app. The web app is the main event:
// everything plays right here in the browser.

// TODO(app-store): set this to the App Store URL once the app is approved, e.g.
// 'https://apps.apple.com/app/idXXXXXXXXXX'. While null, the line renders as
// plain text with no link, so there's never a dead button on the page.
export const APP_STORE_URL = null

export default function AppStoreMention({ className = '' }) {
  return (
    <p className={`app-store-mention ${className}`}>
      {APP_STORE_URL
        ? <>Prefer an app? <a href={APP_STORE_URL} rel="noopener">Get the iPhone app</a></>
        : 'An iPhone app is on the way. You can play everything here in your browser.'}
    </p>
  )
}
