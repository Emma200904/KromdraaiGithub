// src/data/config.ts
export const feedUrls = {
  businesses: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRPWzveH4l-FTZlX11dc7lZXhQlVEK7Jc1olOrbMYI8LbeiUtN2S2fHE3HlZUEMyN9s7uO96bx5OsAV/pub?gid=1964278858&single=true&output=csv',
  marketplace: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRPWzveH4l-FTZlX11dc7lZXhQlVEK7Jc1olOrbMYI8LbeiUtN2S2fHE3HlZUEMyN9s7uO96bx5OsAV/pub?gid=1574145851&single=true&output=csv',
  events: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRPWzveH4l-FTZlX11dc7lZXhQlVEK7Jc1olOrbMYI8LbeiUtN2S2fHE3HlZUEMyN9s7uO96bx5OsAV/pub?gid=604183366&single=true&output=csv',
  notices: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRPWzveH4l-FTZlX11dc7lZXhQlVEK7Jc1olOrbMYI8LbeiUtN2S2fHE3HlZUEMyN9s7uO96bx5OsAV/pub?gid=176496883&single=true&output=csv',
};

export const forms = {
  business: 'https://docs.google.com/forms/d/e/1FAIpQLSeMr5GjTx6nTchAyZiLuNsIUIdUrECuUMlGvmuUX90elMlZsw/viewform?usp=sharing&ouid=111467233040365596168',
  marketplace: 'https://docs.google.com/forms/d/e/1FAIpQLSckX20kx_fLBPfEihcLzOLuqKOXqEVnkX9kg_bRBHmb01mzQg/viewform?usp=sharing&ouid=111467233040365596168',
  sold: 'https://docs.google.com/forms/d/e/1FAIpQLScqLeKwoS2J0j3UY_zacHzA-M-DKWvCOyzASwGH2xoUie0CjQ/viewform?usp=sharing&ouid=111467233040365596168',
  event: 'https://docs.google.com/forms/d/e/1FAIpQLSc_ecCH-iJSZmFqE3qnYWJzvWxSCJo7SebTTg6qKcUBl1bOlA/viewform?usp=sharing&ouid=111467233040365596168',
  notice: 'https://docs.google.com/forms/d/e/1FAIpQLSeW0tEb5451ZyZh1fz4zMQv8ZpeAVVu_jmS_-inPb13coF_Ig/viewform?usp=sharing&ouid=111467233040365596168',
 };

export const emergencyPhone = '+27603591581';
export const showWhatsAppSections = false;
export const whatsappGroups = {
  emergency: '',
  info: '',
  marketplace: '',
  social: '',
};

export const plotMapPath = '/kromdraai-plot-map.svg';

export const plotMapBounds = {
  topLeft: { lat: -24.920466, lng: 27.842329 },
  topRight: { lat: -24.934309, lng: 27.926260 },
  bottomLeft: { lat: -24.973206, lng: 27.832747 },
  bottomRight: { lat: -24.988016, lng: 27.886732 },
};