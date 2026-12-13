const TZ = 'America/Sao_Paulo';

export function formatUpdatedAt(value, now = new Date()) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const time = date.toLocaleTimeString('pt-BR', {
    hour: '2-digit', minute: '2-digit', timeZone: TZ,
  }).replace(':', 'h');
  const sameDay = date.toLocaleDateString('pt-BR', { timeZone: TZ })
    === now.toLocaleDateString('pt-BR', { timeZone: TZ });
  if (sameDay) return time;
  const day = date.toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', timeZone: TZ,
  });
  return `${day} às ${time}`;
}

export function statusModules(meta = {}, weatherAt = null, now = new Date()) {
  return [
    { label: 'NOTAMs (AISWEB)', value: formatUpdatedAt(meta.notam, now) },
    { label: 'Voos / malha', value: formatUpdatedAt(meta.flights, now) },
    { label: 'Clima (Open-Meteo)', value: formatUpdatedAt(weatherAt, now) },
    { label: 'Dados cadastrais', value: formatUpdatedAt(meta.data, now) },
  ].filter((module) => module.value);
}
