# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Storefront configuration

Set `VITE_BACKEND_URL` to the backend origin. To enable Google sign-in, set
`VITE_GOOGLE_CLIENT_ID` to the same client ID configured as `GOOGLE_CLIENT_ID`
on the backend; the Google sign-in button is omitted when it is not configured.

The shopping assistant searches the live product catalog and links to existing
store pages. It does not have a chat or order-tracking backend integration.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
