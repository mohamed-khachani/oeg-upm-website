import { site } from './content';
// Building coordinates/address are published by CeSViMa. The laboratory number
// was supplied by the OEG website maintainer; these are not room-level coordinates.
export const location = site.location;
const { latitude: lat, longitude: lon } = location;
export const googleLocationUrl = `https://www.google.com/maps/search/?api=1&query=${lat}%2C${lon}`;
export const googleEmbedUrl = `https://maps.google.com/maps?q=${lat}%2C${lon}&z=17&output=embed`;
