export const HOME_HTML = String.raw`
  <header class="hero" id="top">

    <div class="hero-body wrap">
      <div class="hero-text">
        <h1>Seu GitHub em carta</h1>
        <p class="hero-sub">Stats, raridade e tipo calculados do seu perfil público</p>
        <form class="gen" id="gen" autocomplete="off" action="/u" method="get" novalidate>
          <label class="sr-only" for="login">Usuário do GitHub</label>
          <div class="gen-field">
            <svg class="i" aria-hidden="true"><use href="#i-at"/></svg><span class="gen-prefix" aria-hidden="true">github.com/</span>
            <input id="login" name="login" type="text" spellcheck="false" placeholder="seu-usuario" autocapitalize="none" required aria-describedby="gen-help">
          </div>
          <button class="btn btn-light" type="submit">Gerar minha carta</button>
        </form>
        <p class="gen-help" id="gen-help" aria-live="polite">Só dados públicos</p>
        <p class="gen-try">Exemplos <a href="/u/torvalds">torvalds</a> <a href="/u/gaearon">gaearon</a> <a href="/u/sindresorhus">sindresorhus</a></p>
      </div>
      <figure class="art" id="art" tabindex="0" role="button" aria-pressed="false" aria-label="Carta lendária de @bruno-oss desenhada em caracteres. Ative para virar a carta">
        <canvas id="glyphs" aria-hidden="true"></canvas>
        <svg class="pins-lines" id="pin-lines" aria-hidden="true"></svg>
        <div class="pins" id="pins" aria-hidden="true"></div>
        <figcaption class="sr-only">A carta lendária de @bruno-oss desenhada com caracteres de código: 91 de OVR, 3.200 estrelas, estágio gigabyte</figcaption>
      </figure>
    </div>
  </header>

  <footer class="foot foot-min">
    <div class="wrap foot-row">
      <p>Projeto pessoal, sem afiliação com o GitHub</p>
      <ul class="foot-links">
        <li><a href="/battle">Batalhas</a></li>
        <li><a href="/readme">README</a></li>
        <li><a href="/about">Como calculamos</a></li>
        <li><a href="/about#d-privacy">Privacidade</a></li>
      </ul>
    </div>
  </footer>
`;
