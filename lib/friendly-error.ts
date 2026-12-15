// Traduz erros técnicos do navegador (quase sempre em inglês) para mensagens
// claras em português. Mensagens já escritas em português passam direto.
const rules: [RegExp, string][] = [
  [/failed to fetch|load failed|networkerror|network request failed|fetch failed|err_[a-z_]+|cors/i,
    'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.'],
  [/dynamically imported module|importing a module script|chunkloaderror|loading chunk/i,
    'Uma parte da página não carregou. Recarregue a página para continuar.'],
  [/timed? ?out|timeout|aborterror|aborted|signal is aborted/i,
    'O servidor demorou para responder. Tente novamente em instantes.'],
  [/unexpected token|unexpected end|json|not valid json|syntaxerror/i,
    'O servidor respondeu de forma inesperada. Tente novamente em instantes.'],
  [/quota|exceeded the quota|storage/i,
    'O espaço de armazenamento do navegador acabou. Remova fotos grandes ou restaure o catálogo original.'],
  [/central directory|end of data|is this a zip|corrupted zip|not a zip/i,
    'Não foi possível ler a planilha. Envie um arquivo .xlsx gerado pelo botão Baixar Excel completo.'],
  [/notallowederror|permission|denied|securityerror/i,
    'O navegador bloqueou esta ação. Confira as permissões e tente novamente.'],
  [/createimagebitmap|could not decode|invalidstateerror|the source image/i,
    'Não foi possível ler esta imagem. Use uma foto JPG, PNG ou WebP.'],
];
const english = /\b(the|failed|error|unexpected|cannot|can't|invalid|undefined|null|network|fetch|timeout|timed|aborted|denied|unknown|reading|properties|is not|load|object|function|type)\b/i;
const portuguese = /[ãõçáéíóúâêôà]|\b(não|uma|um|de|do|da|dos|das|para|com|ou|tente|confira|informe|selecione|limite)\b/i;

export function friendlyError(e: unknown, fallback = 'Algo não saiu como esperado. Tente novamente.') {
  const raw = e instanceof Error ? `${e.name}: ${e.message}` : typeof e === 'string' ? e : '';
  const message = e instanceof Error ? e.message : typeof e === 'string' ? e : '';
  if (!message.trim()) return fallback;
  for (const [pattern, text] of rules) if (pattern.test(raw) && !portuguese.test(message)) return text;
  if (english.test(message) && !portuguese.test(message)) return fallback;
  return message;
}

// Balões nativos de validação (required, minLength...) aparecem no idioma do
// navegador. Este ajuste troca por textos em português em qualquer formulário.
let installed = false;
export function installPortugueseValidation() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  const isField = (t: EventTarget | null): t is Field =>
    t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
  document.addEventListener('invalid', (event) => {
    const field = event.target;
    if (!isField(field) || field.validity.customError) return;
    const v = field.validity;
    const input = field instanceof HTMLInputElement ? field : null;
    let text = 'Confira este campo.';
    if (v.valueMissing) text = input?.type === 'checkbox' ? 'Marque esta opção para continuar.' : field instanceof HTMLSelectElement ? 'Selecione uma opção.' : 'Preencha este campo.';
    else if (v.typeMismatch) text = input?.type === 'email' ? 'Informe um e-mail válido.' : input?.type === 'url' ? 'Informe um endereço válido.' : 'Confira o formato informado.';
    else if (v.tooShort) text = `Use pelo menos ${(field as HTMLInputElement).minLength} caracteres.`;
    else if (v.tooLong) text = `Use no máximo ${(field as HTMLInputElement).maxLength} caracteres.`;
    else if (v.rangeUnderflow) text = `Informe um valor a partir de ${input?.min}.`;
    else if (v.rangeOverflow) text = `Informe um valor até ${input?.max}.`;
    else if (v.stepMismatch) text = 'Informe um valor válido.';
    else if (v.patternMismatch) text = field.title || 'Confira o formato informado.';
    else if (v.badInput) text = 'Informe um número válido.';
    field.setCustomValidity(text);
  }, true);
  const reset = (event: Event) => { if (isField(event.target)) event.target.setCustomValidity(''); };
  document.addEventListener('input', reset, true);
  document.addEventListener('change', reset, true);
}
