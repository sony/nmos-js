import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import registerServiceWorker from './registerServiceWorker';
import { AppThemeProvider } from './theme/ThemeContext';

createRoot(document.getElementById('root')).render(
    <AppThemeProvider>
        <App />
    </AppThemeProvider>
);
registerServiceWorker();
