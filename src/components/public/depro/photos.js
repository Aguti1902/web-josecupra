/** Fotos de fútbol de Unsplash (licencia libre, uso comercial). Se enlazan desde su servidor. */
export const photo = (id, w, h, extra = "") =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=70&w=${w}${h ? `&h=${h}` : ""}${extra}`;

export const PHOTOS = {
  night: "1431324155629-1a6deb1dec8d", // Abigail Keenan
  player: "1560272564-c83b66b1ad12", // Sven Kucinic
};

export const STRIP = [
  { id: "1487466365202-1afdb86c764e", alt: "Campo de fútbol iluminado por los focos de noche" }, // Jonathan Petersson
  { id: "1587329311101-e21a731a0305", alt: "Pies de un futbolista con el balón en el césped" }, // Chaos Soccer Gear
  { id: "1505250469679-203ad9ced0cb", alt: "Jugador dando toques al balón" }, // Ruben Leija
  { id: "1568495019994-e9f1045bf0ac", alt: "Persona mirando un campo de fútbol" }, // Catia Climovich
  { id: "1600679472829-3044539ce8ed", alt: "Botas de fútbol junto al balón" }, // Nigel Msipa
  { id: "1551280857-2b9bbe52acf4", alt: "Jugador a punto de golpear el balón" }, // Kobby Mendez
];
