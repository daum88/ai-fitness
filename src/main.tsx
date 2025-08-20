import React from 'react'
import ReactDOM from 'react-dom/client'
import FirebaseApp from './FirebaseApp'
import './index.css'

// Use Firebase version by default
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <FirebaseApp />
  </React.StrictMode>,
)
