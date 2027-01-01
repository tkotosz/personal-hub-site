import { PAGE_DATA_ID, type PageData } from '../shared/pages.ts';

/** What the server knew when it handed out the page. */
export const pageData = JSON.parse(document.getElementById(PAGE_DATA_ID)!.textContent!) as PageData;
