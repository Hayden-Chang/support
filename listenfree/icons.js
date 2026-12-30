const paths = {
  wave:'M2 10v4M7 6v12M12 2v20M17 7v10M22 10v4',
  apple:'M17.1 1c.15 1.36-.45 2.68-1.17 3.52-.84 1-2.14 1.83-3.49 1.7-.15-1.26.46-2.59 1.22-3.45C14.5 1.82 15.94 1.09 17.1 1Zm3.81 16.25c-.49 1.34-1.03 2.42-1.83 3.56-1.03 1.42-2.12 2.25-3.49 1.95-1.19-.28-1.87-.8-3.33-.8-1.45 0-2.24.59-3.32.82-1.37.29-2.47-.55-3.57-2.09C2.33 16.44 1 9.69 5.79 7.08c1.03-.57 2.43-.89 3.74-.56 1.14.28 2.12.89 2.95.89.78 0 2.29-.87 3.71-.98 1.75-.14 3.5.46 4.67 2.14-3.38 1.96-3.16 6.88.05 8.68Z',
  play:'M6 4.5C6 2.9 7.5 2.1 8.9 3l11.5 7.3c1.25.75 1.25 2.65 0 3.4L8.9 21C7.5 21.9 6 21.1 6 19.5Z',
  pause:'M5 5q0-2 2-2h1q2 0 2 2v14q0 2-2 2H7q-2 0-2-2ZM14 5q0-2 2-2h1q2 0 2 2v14q0 2-2 2h-1q-2 0-2-2Z',
  next:'M4 6c0-1.4 1.15-1.95 2.24-1.2l9.3 6c.94.62.94 1.78 0 2.4l-9.3 6C5.15 19.95 4 19.4 4 18Zm13 .3Q17 5 18.5 5T20 6.3v11.4q0 1.3-1.5 1.3T17 17.7Z',
  prev:'M20 6c0-1.4-1.15-1.95-2.24-1.2l-9.3 6c-.94.62-.94 1.78 0 2.4l9.3 6C18.85 19.95 20 19.4 20 18ZM7 6.3Q7 5 5.5 5T4 6.3v11.4Q4 19 5.5 19T7 17.7Z',
  eye:'M2 12c4.8-9.3 15.2-9.3 20 0-4.8 9.3-15.2 9.3-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  hide:'M3 3l18 18M6.4 6.5C4.4 7.6 3.1 9.8 2 12q4.9 9 14 5.9M10 5.4Q17 4 22 12l-2.5 3.5M10 10a3 3 0 0 0 4 4',
  speed:'M3.4 18a10 10 0 1 1 17.2 0H3.4ZM12 14l4.6-5.1M12 6v1M5.7 11.3l.8.3M18.3 11.3l-.8.3M13.3 14a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 0 1 2.6 0',
  headphones:'M3 15v-3a9 9 0 0 1 18 0v3M3 14h3q2 0 2 2v3q0 2-2 2H5q-2 0-2-2ZM21 14h-3q-2 0-2 2v3q0 2 2 2h1q2 0 2-2Z',
  mic:'M9 5a3 3 0 1 1 6 0v7a3 3 0 1 1-6 0ZM5 11v1a7 7 0 1 0 14 0v-1M12 19v3',
  micoff:'M3 3l18 18M9 5a3 3 0 0 1 6 0v5M9 9v3a3 3 0 0 0 4.7 2.5M5 11v1a7 7 0 0 0 11.7 5.2M19 11v1l-.2 1.4M12 19v3',
  split:'M3 9v6m4-9v12m4-15v18m5-14v10m5-8v6',
  scissors:'M20 4 8 16M8 8l12 12M8.5 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8.5 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  repeat:'M20 9a8.6 8.6 0 1 0-.8 8M20 3v6h-6m-2-1v5l3 1',
  spark:'m10 4 2.2 6 6 2.2-6 2.2L10 21l-2.2-6.6-6-2.2 6-2.2ZM19 2v5m-2.5-2.5h5',
  playlist:'M3 5h18M3 11h10M3 17h7m5-5 6 4-6 4Z',
  cards:'M3 7h14v14H3zM7 3h14v14M7 11h6m-6 5h3',
  books:'M3 3h4v18H3zM10 3h3v18h-3zM16 5l3-1 3 15-3 1Z',
  sound:'M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
  cc:'M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3ZM10 10c-5-4-5 8 0 4M18 10c-5-4-5 8 0 4',
  expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  copy:'M9 9h12v12H9zM15 5V3H3v12h2',
  menu:'M3 8h18M3 16h18', close:'M5 5l14 14M19 5 5 19',
  arrow:'M4 12h16m-7-7 7 7-7 7',chevron:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',up:'M12 20V4m-7 7 7-7 7 7',
  check:'M4 12l5 5L20 6',mail:'M3 5h18v14H3zM3 6l9 7 9-7',
};
export function icon(node,name=node.dataset.icon){
  if (!paths[name]) return;
  const fill=['play','pause','apple','next','prev'].includes(name);
  node.dataset.icon=name;
  node.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" '+(fill?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(name==='wave'?2.8:1.9)+'"')+'><path d="'+paths[name]+'"/></svg>';
}
export function icons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>icon(el))}
