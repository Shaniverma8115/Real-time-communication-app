// main.jsx
// -----------------------------------------------------------------------
// Purpose: React entry point. Mounts <App /> into the #root DOM node
// defined in index.html. StrictMode helps catch potential bugs during
// development (it does not affect the production build).
// -----------------------------------------------------------------------

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
