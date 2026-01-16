/**
 * React Application Entry Point
 * 
 * This file initializes the React application and renders the root App component
 * into the DOM. It's the first file executed when the application starts.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

// Create a root container for React 18+ concurrent rendering
// The root element is defined in public/index.html
const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

// Render the App component wrapped in StrictMode
// StrictMode helps identify potential problems during development:
// - Detects components with unsafe lifecycles
// - Warns about legacy string ref API usage
// - Detects unexpected side effects
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Performance monitoring (optional)
// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals

