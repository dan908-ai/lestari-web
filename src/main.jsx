import React from 'react'
import ReactDOM from 'react-dom/client'
// Font di-host sendiri: tanpa permintaan ke Google Fonts (lebih cepat, lebih privat, cocok dengan CSP).
import '@fontsource-variable/inter/wght.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import App from './App.jsx'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
