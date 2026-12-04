import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startAppearance } from '@/shared/lib/appearance'
import { noteAppOpen } from '@/shared/lib/coach/tips'
import { trackInputModality } from '@/shared/lib/inputModality'
import { trackInstallPrompt } from '@/shared/lib/install/installPrompt'
import { trackKeyboard } from '@/shared/lib/keyboard'
import { showKeyboardDebug } from '@/shared/lib/keyboardDebug'
import { enablePressFeedback } from '@/shared/lib/pressFeedback'
import { preventZoom } from '@/shared/lib/preventZoom'
import './styles/index.css'
import App from './App'

startAppearance()
preventZoom()
enablePressFeedback()
trackKeyboard()
showKeyboardDebug()
trackInputModality()
trackInstallPrompt()
noteAppOpen()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
