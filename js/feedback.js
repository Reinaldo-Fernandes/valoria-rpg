// Sugestões dos jogadores, enviadas por e-mail pelo serviço FormSubmit
const FEEDBACK_EMAIL = 'reinaldo.f.menezes@outlook.com'; // troque pelo seu e-mail

async function sendFeedback() {
  const status = document.querySelector('#fb-status');
  const button = document.querySelector('#btn-feedback');
  const message = document.querySelector('#fb-message').value.trim();
  if (document.querySelector('#fb-trap').value) return; // armadilha para robôs
  if (message.length < 10) { status.textContent = 'Escreva pelo menos 10 caracteres.'; return; }
  if (FEEDBACK_EMAIL.startsWith('SEU-EMAIL')) { status.textContent = 'O envio ainda não foi configurado.'; return; }

  button.disabled = true;
  status.textContent = 'Enviando...';
  try {
    const response = await fetch(`https://formsubmit.co/ajax/${FEEDBACK_EMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: `Valoria: ${document.querySelector('#fb-type').value}`,
        nome: document.querySelector('#fb-name').value.trim() || state.name,
        email: document.querySelector('#fb-email').value.trim() || 'não informado',
        mensagem: message,
        nivel: state.level,
      }),
    });
    const data = await response.json();
    if (!response.ok || String(data.success) !== 'true') throw new Error(data.message);
    document.querySelector('#fb-message').value = '';
    status.textContent = 'Mensagem enviada. Obrigado!';
    setTimeout(() => { button.disabled = false; }, 60000); // evita envios repetidos
  } catch {
    status.textContent = 'Não foi possível enviar agora. Seu texto continua aqui; tente de novo.';
    button.disabled = false;
  }
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#btn-feedback')) sendFeedback();
});