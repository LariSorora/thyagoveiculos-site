// Volta do GitHub: troca o código pelo token e entrega ao painel (Decap CMS).
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookie = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)oauth_state=([^;]+)/);
  let status = 'error', content = { message: 'Falha no login.' };

  if (!code || !state || !cookie || cookie[1] !== state) {
    content = { message: 'Login expirado ou inválido. Feche esta janela e tente de novo.' };
  } else {
    try {
      const r = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'thyagoveiculos-admin' },
        body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: url.origin + '/api/callback' })
      });
      const data = await r.json();
      if (data.access_token) { status = 'success'; content = { token: data.access_token, provider: 'github' }; }
      else content = { message: data.error_description || data.error || 'GitHub não devolveu o token.' };
    } catch (e) { content = { message: 'Erro ao falar com o GitHub.' }; }
  }

  const msg = JSON.stringify(`authorization:github:${status}:${JSON.stringify(content)}`);
  const origem = JSON.stringify(url.origin);
  const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Login</title>
<body style="font-family:system-ui;padding:2rem">${status === 'success' ? 'Login feito. Pode fechar esta janela se ela não fechar sozinha.' : 'Não foi possível entrar. Feche esta janela e tente de novo.'}
<script>
(function(){
  if (!window.opener) return;
  window.addEventListener('message', function (e) {
    if (e.origin !== ${origem}) return;
    window.opener.postMessage(${msg}, e.origin);
    setTimeout(function(){ window.close(); }, 300);
  }, false);
  window.opener.postMessage('authorizing:github', ${origem});
})();
</script></body></html>`;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Set-Cookie': 'oauth_state=; Path=/api; Max-Age=0; Secure; HttpOnly; SameSite=Lax' }
  });
}
