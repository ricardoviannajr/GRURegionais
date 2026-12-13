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

// Malha e cadastro têm data de carga conhecida, sem hora confiável:
// exibem só o dia, sem inventar horário.
function formatUpdatedDay(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: TZ });
}

export function statusModules(meta = {}, weatherAt = null, now = new Date()) {
  return [
    { label: 'NOTAMs (AISWEB)', value: formatUpdatedAt(meta.notam, now) },
    { label: 'Voos / malha', value: formatUpdatedDay(meta.flights) },
    { label: 'Clima (Open-Meteo)', value: formatUpdatedAt(weatherAt, now) },
    { label: 'Dados cadastrais', value: formatUpdatedDay(meta.data) },
  ].filter((module) => module.value);
}
