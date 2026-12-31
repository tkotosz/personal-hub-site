import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PAGE_DATA_ID, type PageData } from '../shared/pages.ts';
import { App } from './App.tsx';
import { keep } from './api.ts';
import './styles/base.css';
import './styles/home.css';
import './styles/map.css';

/** What the server knew when it handed out the page. */
const data = JSON.parse(document.getElementById(PAGE_DATA_ID)?.textContent ?? '{}') as PageData;
if (data.adventures !== undefined) keep('adventures', {}, { publicAdventures: data.adventures });
if (data.numbers !== undefined) keep('numbers', {}, { publicPlaces: data.numbers });
if (data.address !== undefined) keep('address', { slug: data.address.slug }, { publicAddress: data.address });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App missing={data.isMissing === true ? location.pathname : null} first={data} />
  </StrictMode>,
);
