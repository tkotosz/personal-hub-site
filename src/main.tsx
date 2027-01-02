import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { keep } from './api.ts';
import { pageData as data } from './pageData.ts';
import './styles/base.css';
import './styles/home.css';
import './styles/map.css';
import './styles/gear.css';

if (data.adventures !== undefined) keep('adventures', {}, { publicAdventures: data.adventures });
if (data.plans !== undefined) keep('plans', {}, { publicPlans: data.plans });
if (data.lakes !== undefined) keep('lakes', {}, data.lakes);
if (data.numbers !== undefined) keep('numbers', {}, { publicPlaces: data.numbers });
if (data.kits !== undefined) keep('kits', {}, { publicKits: data.kits });
if (data.kit !== undefined) keep('kit', { slug: data.kit.slug }, { publicKit: data.kit });
if (data.address !== undefined) keep('address', { slug: data.address.slug }, { publicAddress: data.address });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App missing={data.isMissing === true ? location.pathname : null} first={data} />
  </StrictMode>,
);
