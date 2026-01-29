import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/common/ErrorBoundary.jsx'

console.log('Main.jsx is executing...');

try {
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error("Root element not found in index.html");
  }
  
  const root = createRoot(rootElement);
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  )
  console.log('React root rendered successfully');
} catch (e) {
  console.error("Critical Main Error:", e);
  document.body.innerHTML = `<div style="color:red; padding:20px;"><h1>Critical Error</h1><p>${e.message}</p></div>`;
}
