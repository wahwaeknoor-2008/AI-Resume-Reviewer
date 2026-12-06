import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans/wght.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './styles/base.css'
import './styles/input.css'
import './styles/report.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<StrictMode><App/></StrictMode>)
