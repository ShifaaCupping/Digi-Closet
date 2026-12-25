// Instellingen van deze versie. Dit is de privé- en testversie van Ayman; een openbare versie krijgt een eigen config.js.
import { START } from './data.js';
export const CONFIG = {
  id: 'ayman', naam: 'Ayman', opslag: 'state',     // sleutel in IndexedDB: niet wijzigen, anders lijkt de kast leeg
  start: START,
  kostenSchakelaar: true,                          // mag je "kosten per keer" zelf aan- en uitzetten?
  achtergrond: { rustig: '#d3cbbd', kleurrijk: '#f1c851' },
};
